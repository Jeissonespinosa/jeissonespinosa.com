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
  resume: string | null;
  resume_url: string | null;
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
};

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
           r.name as resume, r.url as resume_url
    from jobs j left join resumes r on r.id = j.resume_id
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

/** Inserts the postings that are not stored yet. Returns how many were new. */
export async function addJobs(jobs: NewJob[]): Promise<number> {
  const sql = db();
  let added = 0;
  for (const job of jobs) {
    const title = job.title?.trim();
    const url = job.url?.trim();
    if (!title || !url || !/^https?:\/\//i.test(url)) continue;
    const postedOn = job.postedOn && /^\d{4}-\d{2}-\d{2}/.test(job.postedOn) ? job.postedOn.slice(0, 10) : null;
    const rows = await sql`
      insert into jobs (source, dedupe_key, url, title, company, location, description, posted_on)
      values (${job.source ?? "linkedin"}, ${dedupeKey(job)}, ${url}, ${title}, ${job.company?.trim() || null},
              ${job.location?.trim() || null}, ${job.description?.trim() || null}, ${postedOn})
      on conflict (dedupe_key) do nothing returning id
    `;
    added += rows.length;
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
    : "(no resumes have been uploaded yet; return an empty string for resume)";
  return `You triage job postings for one candidate so he can decide quickly which ones to apply to and which resume to send.

${CANDIDATE}

For each posting return:
- segment: the kind of role. forward_deployed = Forward Deployed / field / founding engineer roles that sit with customers. ai_automation = AI agent, automation, n8n or LLM application roles. full_stack = general web or software development. solutions = solutions engineer, technical consultant, implementation or pre-sales. other = anything else.
- fit: 0-100. Score honestly: he will use this to skip postings, so an inflated score wastes his time. Lower the score for hard requirements he does not meet (a required degree, years of experience in a stack he has not used, on-site work outside Colombia), and say which one in the reason.
- resume: the name of the resume below that best matches this posting, copied exactly.
- reason: one or two plain sentences.

When a posting has no description, judge from the title, company and location, and keep the fit score conservative.

Resumes available:
${list}`;
}

/** Postings scoring below this are moved to Discarded on analysis, so the list keeps the valuable ones. */
export const MIN_FIT = 40;

/**
 * Classifies the postings that have no segment yet. Returns how many were analyzed.
 * Kept small per run so it fits comfortably inside one function invocation.
 */
export async function analyzePendingJobs(limit = 15): Promise<number> {
  const sql = db();
  const pending = (await sql`
    select id, title, company, location, description from jobs
    where segment is null and status <> 'discarded'
    order by created_at desc limit ${limit}
  `) as { id: number; title: string; company: string | null; location: string | null; description: string | null }[];
  if (pending.length === 0) return 0;

  const resumes = await listResumes();
  const client = new Anthropic();
  const system = systemPrompt(resumes);
  let analyzed = 0;

  for (const job of pending) {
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
      continue;
    }
    const resume = resumes.find((r) => r.name.toLowerCase() === result.resume.trim().toLowerCase());
    const fit = Math.max(0, Math.min(100, Math.round(result.fit)));
    await sql`
      update jobs set segment = ${result.segment}, fit = ${fit}, resume_id = ${resume?.id ?? null}, reason = ${result.reason},
        status = case when status = 'new' and ${fit}::int < ${MIN_FIT}::int then 'discarded' else status end
      where id = ${job.id}
    `;
    analyzed += 1;
  }
  return analyzed;
}

/** Clears the analysis so postings are matched again (e.g. after adding or changing resumes). */
export async function resetAnalysis(): Promise<void> {
  await db()`
    update jobs set segment = null, fit = null, resume_id = null, reason = null
    where status in ('new', 'saved')
  `;
}
