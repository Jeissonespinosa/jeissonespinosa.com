import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { UserError } from "./data";
import { db } from "./db";
import { ResumeData, defaultResume } from "./resume-schema";

/* ───────────── Types ───────────── */

export const SEGMENTS = ["forward_deployed", "ai_automation", "full_stack", "solutions", "other"] as const;
export type Segment = (typeof SEGMENTS)[number];

export const SEGMENT_LABEL: Record<Segment, string> = {
  forward_deployed: "Forward Deployed",
  ai_automation: "AI & automation",
  full_stack: "Full-stack",
  solutions: "Solutions / consulting",
  other: "Other",
};

export const JOB_STATUSES = ["new", "saved", "applied", "discarded"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const STATUS_LABEL: Record<JobStatus, string> = {
  new: "New",
  saved: "Saved",
  applied: "Applied",
  discarded: "Discarded",
};

export type Resume = {
  id: number;
  name: string;
  focus: string;
  url: string | null;
};

export type Job = {
  id: number;
  source: string;
  url: string;
  title: string;
  company: string | null;
  location: string | null;
  posted_on: string | null;
  segment: Segment | null;
  fit: number | null;
  reason: string | null;
  status: JobStatus;
  contact_name: string | null;
  contact_title: string | null;
  contact_url: string | null;
  resume_id: number | null;
  resume: string | null;
  created_at: string;
};

export type NewJob = {
  source?: string;
  externalId?: string | null;
  url: string;
  title: string;
  company?: string | null;
  location?: string | null;
  description?: string | null;
  postedOn?: string | null;
  /** Persona que publicó la vacante, cuando LinkedIn la muestra. */
  contactName?: string | null;
  contactTitle?: string | null;
  contactUrl?: string | null;
};

/* ───────────── Country ───────────── */

/**
 * País de la vacante a partir de la ubicación, que LinkedIn escribe de muchas formas:
 * "Bogota, D.C., Capital District, Colombia", "New York, NY", "San Francisco Bay Area", "Latin America".
 */
export function countryOf(location: string | null): string {
  const text = (location ?? "").trim();
  if (!text) return "Unknown";
  if (/united states|\busa\b|bay area|metropolitan area|, [A-Z]{2}$/i.test(text)) return "United States";
  const last = text.split(",").pop()?.trim() ?? "";
  return last.replace(/\s*\((remote|hybrid|on-site)\)$/i, "") || "Unknown";
}

/* ───────────── Resumes ───────────── */

export async function listResumes(): Promise<Resume[]> {
  return (await db()`
    select id, name, focus, url from resumes where not archived order by name
  `) as Resume[];
}

export async function createResume(name: string, focus: string, url: string | null): Promise<void> {
  if (!name) throw new UserError("Give the resume a name.");
  if (!focus) throw new UserError("Describe what kind of role this resume targets.");
  if (url && !/^https?:\/\//i.test(url)) throw new UserError("The link must start with http:// or https://.");
  // Cada versión arranca con los datos del perfil y su nombre como titular; luego se ajusta en el editor.
  const data = JSON.stringify(defaultResume(name));
  const rows = await db()`
    insert into resumes (name, focus, url, data) values (${name}, ${focus}, ${url}, ${data}::jsonb)
    on conflict (name) do nothing returning id
  `;
  if (rows.length === 0) throw new UserError(`There is already a resume called "${name}".`);
}

export type ResumeDetail = Resume & { data: ResumeData };

export async function getResume(id: number): Promise<ResumeDetail | null> {
  const rows = (await db()`
    select id, name, focus, url, data from resumes where id = ${id} and not archived
  `) as (Resume & { data: unknown })[];
  if (rows.length === 0) return null;
  // Las versiones creadas antes del editor no tienen contenido: se les da el punto de partida.
  const parsed = ResumeData.safeParse(rows[0].data);
  return { ...rows[0], data: parsed.success ? parsed.data : defaultResume(rows[0].name) };
}

/** Guarda el contenido de una versión a partir del JSON del editor. */
export async function saveResumeData(id: number, json: string): Promise<void> {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new UserError("The resume content is not valid JSON. Check for a missing comma or quote.");
  }
  const parsed = ResumeData.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new UserError(`Resume content: ${issue.path.join(".") || "root"}: ${issue.message}`);
  }
  await db()`update resumes set data = ${JSON.stringify(parsed.data)}::jsonb where id = ${id}`;
}

const Tailored = z.object({
  label: z.string().describe("Headline under the name, close to the posting's job title but true to his profile"),
  summary: z.string().describe("2 to 4 lines written for this posting"),
  skills: z.array(z.object({ name: z.string(), keywords: z.array(z.string()) })),
  work: z
    .array(z.object({ highlights: z.array(z.string()) }))
    .describe("One entry per work entry of the base resume, in the same order"),
});

const TAILOR_SYSTEM = `You adapt a resume to one job posting. The resume must pass an ATS keyword screen and still be completely true.

You receive the base resume as JSON and the posting. Return the headline, the summary, the skill groups and the highlights of each work entry, in the same order as the base resume.

Rules:
- Use only facts present in the base resume. Never add a tool, employer, metric, degree, certification or years of experience that is not there. If the posting asks for something he does not have, leave it out.
- Reorder and rephrase so what matches the posting comes first, using the posting's own wording where it describes the same thing he did.
- Skills: keep only real skills from the base resume, most relevant first, in 3 or 4 groups.
- Highlights: start with an action verb, one line each, at most 5 per entry and 2 for the oldest roles. Drop the ones irrelevant to this posting.
- He has no engineering degree: never call him an engineer. In the headline use Builder, Developer or Specialist, even when the posting's title says Engineer.
- Plain English, no first person pronouns in highlights, no buzzwords, no exclamation marks.`;

const LETTER_SYSTEM = `You write the cover letter for a job application form. You receive the applicant's resume as JSON and the posting.

Write 130 to 180 words in three short paragraphs: why this role and company, the two or three things he has built that match what the posting asks for, and a closing line saying he would like to talk. Start with "Hello [company] team," and end with his name on its own line.

Rules:
- Use only facts from the resume. Do not claim tools, years or experience that are not there, and do not apologize for what is missing.
- He has no engineering degree: never call him an engineer.
- Write in English, or in Spanish if the posting is in Spanish. First person, plain and specific, no flattery, no buzzwords, no exclamation marks.
- Plain text only: no markdown, no subject line, no placeholders.`;

/** Carta de presentación para el formulario de una vacante, escrita a partir de la hoja ya ajustada. */
async function writeCoverLetter(role: string, resume: ResumeData): Promise<string> {
  const response = await new Anthropic().messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    thinking: { type: "adaptive" },
    output_config: { effort: "low" },
    system: [{ type: "text", text: LETTER_SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: `Resume:\n${JSON.stringify({ ...resume, coverLetter: undefined })}\n\nPosting: ${role}` }],
  });
  return response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
}

/**
 * Crea la hoja de vida ajustada a una oferta y la deja enlazada a ella.
 * Claude solo reescribe titular, resumen, habilidades y logros; empresas, fechas y estudios no cambian.
 * Devuelve el id de la versión, nueva o ya existente.
 */
export async function tailorResume(id: number): Promise<number> {
  const sql = db();
  const rows = (await sql`select company, title, description from jobs where id = ${id}`) as {
    company: string | null;
    title: string | null;
    description: string | null;
  }[];
  const posting = rows[0];
  if (!posting) throw new UserError("That posting no longer exists.");
  if (!posting.description) throw new UserError("This posting has no description to tailor the resume to.");

  const title = posting.title ?? "Role";
  const name = `${posting.company ?? "Company"} · ${title}`.slice(0, 120);
  const role = `${title} at ${posting.company ?? "unknown"}\n\n${posting.description}`;
  const existing = (await sql`select id, data from resumes where name = ${name} and not archived`) as {
    id: number;
    data: unknown;
  }[];
  if (existing[0]) {
    // Las versiones creadas antes de la carta la reciben sin tocar el resto de su contenido.
    const saved = ResumeData.safeParse(existing[0].data);
    if (saved.success && !saved.data.coverLetter) {
      const withLetter = { ...saved.data, coverLetter: await writeCoverLetter(role, saved.data) };
      await sql`update resumes set data = ${JSON.stringify(withLetter)}::jsonb where id = ${existing[0].id}`;
    }
    await sql`update jobs set resume_id = ${existing[0].id} where id = ${id}`;
    return existing[0].id;
  }

  const base = defaultResume();
  const response = await new Anthropic().messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 8000,
    thinking: { type: "adaptive" },
    output_config: { effort: "medium", format: zodOutputFormat(Tailored) },
    system: [{ type: "text", text: TAILOR_SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content: `Base resume:\n${JSON.stringify(base)}\n\nPosting: ${title} at ${posting.company ?? "unknown"}\n\n${posting.description}`,
      },
    ],
  });
  const result = response.parsed_output;
  if (response.stop_reason === "refusal" || !result) {
    throw new UserError("Could not write the tailored resume. Try again.");
  }

  const data: ResumeData = {
    ...base,
    basics: { ...base.basics, label: result.label, summary: result.summary },
    skills: result.skills.length > 0 ? result.skills : base.skills,
    work: base.work.map((entry, index) => ({
      ...entry,
      highlights: result.work.length === base.work.length ? result.work[index].highlights : entry.highlights,
    })),
  };
  data.coverLetter = await writeCoverLetter(role, data);
  const created = (await sql`
    insert into resumes (name, focus, data) values (${name}, ${`Tailored to ${title}`}, ${JSON.stringify(data)}::jsonb)
    on conflict (name) do update set archived = false, data = excluded.data
    returning id
  `) as { id: number }[];
  await sql`update jobs set resume_id = ${created[0].id} where id = ${id}`;
  return created[0].id;
}

export async function archiveResume(id: number): Promise<void> {
  await db()`update resumes set archived = true where id = ${id}`;
}

/* ───────────── Jobs ───────────── */

export async function listJobs(filter: { status?: JobStatus; segment?: Segment } = {}): Promise<Job[]> {
  const status = filter.status ?? null;
  const segment = filter.segment ?? null;
  return (await db()`
    select j.id, j.source, j.url, j.title, j.company, j.location, j.posted_on::text as posted_on,
           j.segment, j.fit, j.reason, j.status, j.created_at::text as created_at,
           j.contact_name, j.contact_title, j.contact_url,
           r.id as resume_id, r.name as resume
    from jobs j left join resumes r on r.id = j.resume_id and not r.archived
    where (${status}::text is null or j.status = ${status})
      and (${segment}::text is null or j.segment = ${segment})
    order by j.fit desc nulls last, j.created_at desc
    limit 300
  `) as Job[];
}

export async function jobCounts(): Promise<Record<JobStatus, number> & { pending: number }> {
  const rows = (await db()`
    select status, count(*)::int as n, count(*) filter (where segment is null)::int as pending
    from jobs group by status
  `) as { status: JobStatus; n: number; pending: number }[];
  const counts = { new: 0, saved: 0, applied: 0, discarded: 0, pending: 0 };
  for (const row of rows) {
    counts[row.status] = row.n;
    if (row.status !== "discarded") counts.pending += row.pending;
  }
  return counts;
}

/** Stable key so the same posting is never stored twice, whatever tracking params its URL carries. */
function dedupeKey(job: NewJob): string {
  const source = job.source ?? "linkedin";
  if (job.externalId) return `${source}:${job.externalId}`;
  const linkedinId = job.url.match(/linkedin\.com\/jobs\/view\/(?:[^/?#]*-)?(\d{6,})/i)?.[1];
  if (linkedinId) return `linkedin:${linkedinId}`;
  return `${source}:${job.url.split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase()}`;
}

/**
 * Same role at the same company, whatever city it is listed in. Staffing firms publish one opening
 * in a dozen cities ("… - Remote Work | REF#123"); only one copy is worth reading and scoring.
 */
export function roleKey(company: string | null | undefined, title: string): string {
  const role = title
    .toLowerCase()
    .replace(/\s*[-|(]\s*(remote|ref#|trabajo remoto).*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return `${(company ?? "").toLowerCase().trim()}|${role}`;
}

/** Inserts the postings that are not stored yet. Returns how many were new. */
export async function addJobs(jobs: NewJob[]): Promise<number> {
  const sql = db();
  const recent = (await sql`
    select company, title from jobs where created_at > now() - interval '30 days'
  `) as { company: string | null; title: string }[];
  const seen = new Set(recent.map((job) => roleKey(job.company, job.title)));
  // De una vacante repetida en varias ciudades se guarda primero la copia de Colombia.
  const ordered = [...jobs].sort(
    (a, b) => Number(/colombia/i.test(b.location ?? "")) - Number(/colombia/i.test(a.location ?? "")),
  );

  let added = 0;
  for (const job of ordered) {
    const title = job.title?.trim();
    const url = job.url?.trim();
    if (!title || !url || !/^https?:\/\//i.test(url)) continue;
    const role = roleKey(job.company, title);
    if (job.company?.trim() && seen.has(role)) continue;
    const postedOn = job.postedOn && /^\d{4}-\d{2}-\d{2}/.test(job.postedOn) ? job.postedOn.slice(0, 10) : null;
    const contactUrl = job.contactUrl?.trim().split(/[?#]/)[0];
    const rows = await sql`
      insert into jobs (source, dedupe_key, url, title, company, location, description, posted_on,
                        contact_name, contact_title, contact_url)
      values (${job.source ?? "linkedin"}, ${dedupeKey(job)}, ${url}, ${title}, ${job.company?.trim() || null},
              ${job.location?.trim() || null}, ${job.description?.trim() || null}, ${postedOn},
              ${job.contactName?.trim() || null}, ${job.contactTitle?.trim() || null},
              ${contactUrl && /^https?:\/\//i.test(contactUrl) ? contactUrl : null})
      on conflict (dedupe_key) do nothing returning id
    `;
    added += rows.length;
    seen.add(role);
  }
  return added;
}

export async function setJobStatus(id: number, status: JobStatus): Promise<void> {
  await db()`update jobs set status = ${status} where id = ${id}`;
}

/* ───────────── Segmentation and resume matching (Claude) ───────────── */

const Analysis = z.object({
  segment: z.enum(SEGMENTS),
  fit: z.number().int().describe("0-100: how well the candidate matches this posting"),
  resume: z.string().describe("Exact name of the resume to send, or an empty string if none fits"),
  reason: z.string().describe("One or two sentences: why this fit score and why that resume"),
});

const CANDIDATE = `The candidate is Jeisson Espinosa, based in Colombia, looking for remote roles (or roles in Colombia). He builds AI agents, automations and custom software end to end and works directly with clients: n8n, Claude and Claude Code, React, TypeScript, Node.js, Next.js, Supabase/PostgreSQL, REST APIs, webhooks, Vercel, AWS, Webflow. Background: 3+ years at Pass Gallery (Lead Developer, then promoted to Business Automation Specialist, AI), independent client work building custom CRMs and automations, earlier product, frontend and data analysis roles. He does not hold an engineering degree.`;

function systemPrompt(resumes: Resume[]): string {
  const list = resumes.length
    ? resumes.map((r) => `- "${r.name}": ${r.focus}`).join("\n")
    : "(none: a resume is written for each posting afterwards; return an empty string for resume)";
  return `You triage job postings for one candidate so he can decide quickly which ones to apply to and which resume to send.

${CANDIDATE}

For each posting return:
- segment: the kind of role. forward_deployed = Forward Deployed / field / founding engineer roles that sit with customers. ai_automation = AI agent, automation, n8n or LLM application roles. full_stack = general web or software development. solutions = solutions engineer, technical consultant, implementation or pre-sales. other = anything else.
- fit: 0-100. Score honestly: he will use this to skip postings, so an inflated score wastes his time. Lower the score for hard requirements he does not meet (a required degree, years of experience in a stack he has not used, on-site work outside Colombia), and say which one in the reason.
- resume: the name of the resume below that best matches this posting, copied exactly, or an empty string when the list is empty.
- reason: one or two plain sentences about the fit. Do not mention resumes or this list in the reason.

When a posting has no description, judge from the title, company and location, and keep the fit score conservative.

Resumes available:
${list}`;
}

/** Postings scoring below this are moved to Discarded on analysis, so the list keeps the valuable ones. */
export const MIN_FIT = 40;

/** Postings analyzed at the same time, so a full scan fits inside one function invocation. */
const ANALYSIS_CONCURRENCY = 8;

/**
 * Classifies the postings that have no segment yet. Returns how many were analyzed.
 * `until` (a timestamp) stops it from starting new batches, so the caller stays inside its time limit.
 */
export async function analyzePendingJobs(limit = 40, until = Number.POSITIVE_INFINITY): Promise<number> {
  const sql = db();
  const pending = (await sql`
    select id, title, company, location, description from jobs
    where segment is null and status <> 'discarded'
    order by created_at desc limit ${limit}
  `) as { id: number; title: string; company: string | null; location: string | null; description: string | null }[];
  if (pending.length === 0) return 0;

  // Las hojas ajustadas a una vacante no se ofrecen para otras: solo las versiones generales.
  const resumes = (await listResumes()).filter((resume) => !resume.focus.startsWith("Tailored to "));
  const client = new Anthropic();
  const system = systemPrompt(resumes);

  const analyze = async (job: (typeof pending)[number]): Promise<boolean> => {
    const posting = [
      `Title: ${job.title}`,
      `Company: ${job.company ?? "unknown"}`,
      `Location: ${job.location ?? "unknown"}`,
      `Description:\n${job.description ?? "(not available)"}`,
    ].join("\n");

    const response = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: zodOutputFormat(Analysis) },
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: posting }],
    });

    const result = response.parsed_output;
    if (response.stop_reason === "refusal" || !result) {
      console.error("[work] could not analyze job", job.id, response.stop_reason);
      return false;
    }
    const resume = resumes.find((r) => r.name.toLowerCase() === result.resume.trim().toLowerCase());
    const fit = Math.max(0, Math.min(100, Math.round(result.fit)));
    await sql`
      update jobs set segment = ${result.segment}, fit = ${fit}, resume_id = coalesce(${resume?.id ?? null}, resume_id),
        reason = ${result.reason},
        status = case when status = 'new' and ${fit}::int < ${MIN_FIT}::int then 'discarded' else status end
      where id = ${job.id}
    `;
    return true;
  };

  let analyzed = 0;
  for (let start = 0; start < pending.length && Date.now() < until; start += ANALYSIS_CONCURRENCY) {
    const results = await Promise.allSettled(pending.slice(start, start + ANALYSIS_CONCURRENCY).map(analyze));
    for (const result of results) {
      if (result.status === "fulfilled") analyzed += result.value ? 1 : 0;
      // Una oferta que falla (límite de la API, respuesta cortada) queda pendiente para el siguiente intento.
      else console.error("[work] analysis failed", result.reason);
    }
  }
  return analyzed;
}

/** Clears the scores so open postings are analyzed again. The resume written for a posting stays linked. */
export async function resetAnalysis(): Promise<void> {
  await db()`
    update jobs set segment = null, fit = null, reason = null
    where status in ('new', 'saved')
  `;
}
