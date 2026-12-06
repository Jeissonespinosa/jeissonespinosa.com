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
  status: LeadStatus;
};

export type NewLead = {
  company: string;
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

/* ───────────── Leads ───────────── */

export async function listLeads(status: LeadStatus): Promise<Lead[]> {
  return (await db()`
    select id, company, website, linkedin_url, industry, employees, signal, signal_url,
           contact_name, contact_title, contact_url, fit, angle, reason, status
    from leads where status = ${status}
    order by fit desc nulls last, created_at desc
    limit 300
  `) as Lead[];
}

export async function leadCounts(): Promise<Record<LeadStatus, number> & { pending: number }> {
  const rows = (await db()`
    select status, count(*)::int as n, count(*) filter (where fit is null)::int as pending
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
                         signal, signal_url, signal_detail, contact_name, contact_title, contact_url)
      values (${key}, ${company}, ${lead.website || null}, ${linkedinUrl},
              ${lead.industry || null}, ${lead.employees ?? null}, ${lead.about || null},
              ${lead.signal || null}, ${lead.signalUrl || null}, ${lead.signalDetail || null},
              ${lead.contactName || null}, ${lead.contactTitle || null}, ${cleanUrl(lead.contactUrl)})
      on conflict (dedupe_key) do nothing returning id
    `;
    added += rows.length;
  }
  return added;
}

export async function setLeadStatus(id: number, status: LeadStatus): Promise<void> {
  await db()`update leads set status = ${status} where id = ${id}`;
}

/* ───────────── Qualification (Claude) ───────────── */

/** Los prospectos con puntaje menor a este pasan a Discarded al calificarse. */
export const MIN_LEAD_FIT = 40;

const Qualification = z.object({
  fit: z.number().int().describe("0-100: how likely this company is to hire an independent builder for this need"),
  angle: z.string().describe("One or two sentences he could open an outreach message with, tied to their posting"),
  reason: z.string().describe("One or two sentences explaining the score"),
});

const SYSTEM = `You qualify potential clients for an independent builder so he can decide who is worth contacting.

He is Jeisson Espinosa, based in Colombia, working remotely in English and Spanish. He designs, builds and runs AI agents, automations (n8n, Claude), custom CRMs, internal tools and integrations (REST APIs, webhooks, Supabase/PostgreSQL, Next.js) for small and mid-size companies, owning the work from discovery to production. Past client work: a custom CRM with automated onboarding, reminders and document review for a certification body; an AI agent that evaluates support conversations plus a feedback dashboard; an Instagram lead-sourcing pipeline; a fully automated YouTube channel; a law firm CRM with automated contracts.

Each lead is a company that published a job posting. The posting is evidence of a need he might be able to cover as a contractor, faster than a hire.

Return:
- fit: 0-100. Score honestly, because he will skip low scores. Higher when the company is small or mid-size, the posting describes work he has already delivered, and there is a named person to contact. Lower for staffing agencies and recruiters posting for someone else, large enterprises with procurement, roles that need on-site presence, clearance or a stack he does not use, and postings that are really for a full team.
- angle: one or two sentences he could open a message with. Refer to what their posting says they need and to the most relevant thing he has built. Plain and specific, no flattery.
- reason: one or two sentences on why this score.`;

export async function analyzePendingLeads(limit = 8): Promise<number> {
  const sql = db();
  const pending = (await sql`
    select id, company, industry, employees, about, signal, signal_detail, contact_name, contact_title from leads
    where fit is null and status <> 'discarded'
    order by created_at desc limit ${limit}
  `) as {
    id: number;
    company: string;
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
  for (const lead of pending) {
    const content = [
      `Company: ${lead.company}`,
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
      continue;
    }
    const fit = Math.max(0, Math.min(100, Math.round(result.fit)));
    await sql`
      update leads set fit = ${fit}, angle = ${result.angle}, reason = ${result.reason},
        status = case when status = 'new' and ${fit}::int < ${MIN_LEAD_FIT}::int then 'discarded' else status end
      where id = ${lead.id}
    `;
    analyzed += 1;
  }
  return analyzed;
}
