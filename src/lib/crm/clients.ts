import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { db } from "./db";

/* ───────────── Types ───────────── */

export const LEAD_STATUSES = ["new", "contacted", "replied", "won", "discarded"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  replied: "Replied",
  won: "Won",
  discarded: "Discarded",
};

/** Variantes de la prueba A/B de mensajes. */
export const VARIANTS = ["a", "b"] as const;
export type Variant = (typeof VARIANTS)[number];

export const VARIANT_LABEL: Record<Variant, string> = {
  a: "A · Their need",
  b: "B · A result",
};

export type Lead = {
  id: number;
  company: string;
  website: string | null;
  linkedin_url: string | null;
  industry: string | null;
  employees: number | null;
  signal: string | null;
  signal_url: string | null;
  contact_name: string | null;
  contact_title: string | null;
  contact_url: string | null;
  fit: number | null;
  angle: string | null;
  reason: string | null;
  location: string | null;
  variant: Variant | null;
  message: string | null;
  status: LeadStatus;
};

export type NewLead = {
  company: string;
  location?: string | null;
  website?: string | null;
  linkedinUrl?: string | null;
  industry?: string | null;
  employees?: number | null;
  about?: string | null;
  signal?: string | null;
  signalUrl?: string | null;
  signalDetail?: string | null;
  contactName?: string | null;
  contactTitle?: string | null;
  contactUrl?: string | null;
};

/* ───────────── Countries ───────────── */

export const COUNTRIES = ["us", "co", "pa", "ec", "sv", "other"] as const;
export type Country = (typeof COUNTRIES)[number];

export const COUNTRY_LABEL: Record<Country, string> = {
  us: "United States",
  co: "Colombia",
  pa: "Panama",
  ec: "Ecuador",
  sv: "El Salvador",
  other: "Other",
};

/** País a partir de la ubicación de la vacante, que LinkedIn escribe de muchas formas ("New York, NY", "Bay Area"). */
export function countryOf(location: string | null): Country {
  const text = (location ?? "").toLowerCase();
  if (text.includes("colombia")) return "co";
  if (text.includes("panam")) return "pa";
  if (text.includes("ecuador")) return "ec";
  if (text.includes("el salvador")) return "sv";
  if (/united states|bay area|metropolitan area|, [a-z]{2}$/.test(text)) return "us";
  return "other";
}

/* ───────────── Leads ───────────── */

export async function listLeads(status: LeadStatus): Promise<Lead[]> {
  return (await db()`
    select id, company, website, linkedin_url, industry, employees, signal, signal_url,
           contact_name, contact_title, contact_url, fit, angle, reason, location, variant, message, status
    from leads where status = ${status}
    order by fit desc nulls last, created_at desc
    limit 300
  `) as Lead[];
}

export async function leadCounts(): Promise<Record<LeadStatus, number> & { pending: number }> {
  const rows = (await db()`
    select status, count(*)::int as n, count(*) filter (where fit is null and contact_name is not null)::int as pending
    from leads group by status
  `) as { status: LeadStatus; n: number; pending: number }[];
  const counts = { new: 0, contacted: 0, replied: 0, won: 0, discarded: 0, pending: 0 };
  for (const row of rows) {
    counts[row.status] = row.n;
    if (row.status !== "discarded") counts.pending += row.pending;
  }
  return counts;
}

function cleanUrl(url: string | null | undefined): string | null {
  return url?.split(/[?#]/)[0].replace(/\/+$/, "") || null;
}

/** Una empresa es un solo prospecto aunque publique varias vacantes. Devuelve cuántos eran nuevos. */
export async function addLeads(leads: NewLead[]): Promise<number> {
  const sql = db();
  let added = 0;
  for (const lead of leads) {
    const company = lead.company?.trim();
    if (!company) continue;
    const linkedinUrl = cleanUrl(lead.linkedinUrl);
    const key = (linkedinUrl ?? company).toLowerCase();
    const rows = await sql`
      insert into leads (dedupe_key, company, website, linkedin_url, industry, employees, about,
                         signal, signal_url, signal_detail, contact_name, contact_title, contact_url,
                         location, variant)
      values (${key}, ${company}, ${lead.website || null}, ${linkedinUrl},
              ${lead.industry || null}, ${lead.employees ?? null}, ${lead.about || null},
              ${lead.signal || null}, ${lead.signalUrl || null}, ${lead.signalDetail || null},
              ${lead.contactName || null}, ${lead.contactTitle || null}, ${cleanUrl(lead.contactUrl)},
              ${lead.location || null}, case when random() < 0.5 then 'a' else 'b' end)
      on conflict (dedupe_key) do nothing returning id
    `;
    added += rows.length;
  }
  return added;
}

export type VariantStats = { variant: Variant; sent: number; replies: number };

/** Mensajes enviados y respuestas por variante, para comparar cuál funciona mejor. */
export async function variantStats(): Promise<VariantStats[]> {
  const rows = (await db()`
    select variant,
           count(*) filter (where status in ('contacted', 'replied', 'won'))::int as sent,
           count(*) filter (where status in ('replied', 'won'))::int as replies
    from leads where variant is not null group by variant
  `) as VariantStats[];
  return VARIANTS.map((variant) => rows.find((row) => row.variant === variant) ?? { variant, sent: 0, replies: 0 });
}

export async function setLeadStatus(id: number, status: LeadStatus): Promise<void> {
  await db()`update leads set status = ${status} where id = ${id}`;
}

/* ───────────── Qualification (Claude) ───────────── */

/** Los prospectos con puntaje menor a este pasan a Discarded al calificarse. */
export const MIN_LEAD_FIT = 40;

const Qualification = z.object({
  fit: z.number().int().describe("0-100: how likely this company is to hire an independent builder for this need"),
  message: z.string().describe("The outreach message, ready to send, written in the style asked for this lead"),
  reason: z.string().describe("One or two sentences explaining the score"),
});

const SYSTEM = `You qualify potential clients for an independent builder so he can decide who is worth contacting.

He is Jeisson Espinosa, based in Colombia, working remotely in English and Spanish. He designs, builds and runs AI agents, automations (n8n, Claude), custom CRMs, internal tools and integrations (REST APIs, webhooks, Supabase/PostgreSQL, Next.js) for small and mid-size companies, owning the work from discovery to production. Past client work: a custom CRM with automated onboarding, reminders and document review for a certification body; an AI agent that evaluates support conversations plus a feedback dashboard; an Instagram lead-sourcing pipeline; a fully automated YouTube channel; a law firm CRM with automated contracts.

Each lead is a company that published a job posting. The posting is evidence of a need he might be able to cover as a contractor, faster than a hire.

Return:
- fit: 0-100. Score honestly, because he will skip low scores. Higher when the company is small or mid-size, the posting describes work he has already delivered, and there is a named person to contact. Lower for staffing agencies and recruiters posting for someone else, large enterprises with procurement, roles that need on-site presence, clearance or a stack he does not use, and postings that are really for a full team.
- message: the first message he will send on LinkedIn to the person who posted, or to the company if no person is named. Under 300 characters so it fits a connection note. Write it in Spanish when the company is in Latin America or the posting is in Spanish, otherwise in English. First person, plain and specific, no flattery, no exclamation marks, no links, no offer to "hop on a call". End with one easy question. Each lead states which style to use:
  - Style A (their need): open with what their posting says they need and say he builds exactly that as an independent contractor.
  - Style B (a result): open with the one past project of his closest to their business and what it does for that client, then connect it to them.
- reason: one or two sentences on why this score.

Company size: his best clients have between 10 and 200 employees. Score companies outside that range lower.`;

/**
 * Califica y redacta el mensaje solo para prospectos con una persona de contacto:
 * sin alguien a quien escribirle, el mensaje no tiene destinatario.
 */
export async function analyzePendingLeads(limit = 8): Promise<number> {
  const sql = db();
  const pending = (await sql`
    select id, company, location, variant, industry, employees, about, signal, signal_detail, contact_name, contact_title
    from leads
    where fit is null and status <> 'discarded' and contact_name is not null
    order by created_at desc limit ${limit}
  `) as {
    id: number;
    company: string;
    location: string | null;
    variant: Variant | null;
    industry: string | null;
    employees: number | null;
    about: string | null;
    signal: string | null;
    signal_detail: string | null;
    contact_name: string | null;
    contact_title: string | null;
  }[];
  if (pending.length === 0) return 0;

  const client = new Anthropic();
  let analyzed = 0;
  const qualify = async (lead: (typeof pending)[number]) => {
    const content = [
      `Message style: ${lead.variant === "b" ? "B (a result)" : "A (their need)"}`,
      `Company: ${lead.company}`,
      `Location of the posting: ${lead.location ?? "unknown"}`,
      `Industry: ${lead.industry ?? "unknown"}`,
      `Employees: ${lead.employees ?? "unknown"}`,
      `About the company:\n${lead.about ?? "(not available)"}`,
      `Job posting title: ${lead.signal ?? "unknown"}`,
      `Posted by: ${lead.contact_name ? `${lead.contact_name} (${lead.contact_title ?? "title unknown"})` : "unknown"}`,
      `Job posting text:\n${lead.signal_detail ?? "(not available)"}`,
    ].join("\n");

    const response = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: zodOutputFormat(Qualification) },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }],
    });
    const result = response.parsed_output;
    if (response.stop_reason === "refusal" || !result) {
      console.error("[clients] could not qualify lead", lead.id, response.stop_reason);
      return;
    }
    const fit = Math.max(0, Math.min(100, Math.round(result.fit)));
    await sql`
      update leads set fit = ${fit}, message = ${result.message}, variant = coalesce(variant, 'a'), reason = ${result.reason},
        status = case when status = 'new' and ${fit}::int < ${MIN_LEAD_FIT}::int then 'discarded' else status end
      where id = ${lead.id}
    `;
    analyzed += 1;
  };
  // De a cuatro a la vez: suficiente para no esperar una por una sin chocar con los límites de la API.
  for (let start = 0; start < pending.length; start += 4) {
    await Promise.all(pending.slice(start, start + 4).map(qualify));
  }
  return analyzed;
}
