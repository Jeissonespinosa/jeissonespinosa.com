import "server-only";
import { datasetItems, startJobsRun, waitForRun } from "./apify";
import { addLeads, analyzePendingLeads, type NewLead } from "./clients";
import { UserError } from "./data";
import { db } from "./db";
import { addJobs, analyzePendingJobs, type NewJob } from "./work";

export const SCAN_KINDS = ["jobs", "clients"] as const;
export type ScanKind = (typeof SCAN_KINDS)[number];

export type Search = { id: number; label: string; url: string };
export type Scan = {
  id: number;
  run_id: string;
  dataset_id: string;
  status: "running" | "done" | "failed";
  found: number | null;
  added: number | null;
  created_at: string;
};

/** Ventanas de fecha del filtro f_TPR de LinkedIn, en segundos. */
export const POSTED = { day: "r86400", week: "r604800", month: "r2592000" } as const;
export type Posted = keyof typeof POSTED;

/** Cuántas publicaciones se leen por búsqueda en cada ejecución. */
const LIMIT_PER_SEARCH = 40;
/** Cuánto espera una acción a que Apify termine antes de dejar la ejecución en curso. */
const WAIT_SECONDS = 180;

/* ───────────── Searches ───────────── */

export async function listSearches(kind: ScanKind): Promise<Search[]> {
  return (await db()`select id, label, url from searches where kind = ${kind} order by id`) as Search[];
}

export async function createSearch(
  kind: ScanKind,
  input: { keywords: string; location: string; posted: Posted; url: string },
): Promise<void> {
  let url = input.url;
  let label = input.keywords;
  if (url) {
    if (!/^https:\/\/([a-z]+\.)?linkedin\.com\/jobs\/search/i.test(url)) {
      throw new UserError("Paste a LinkedIn jobs search link (https://www.linkedin.com/jobs/search/…).");
    }
    label ||= new URL(url).searchParams.get("keywords") || "LinkedIn search";
  } else {
    if (!input.keywords) throw new UserError("Write the keywords to search for, or paste a LinkedIn search link.");
    const query = new URLSearchParams({ keywords: input.keywords, f_TPR: POSTED[input.posted] });
    if (input.location) {
      query.set("location", input.location);
      label = `${label} · ${input.location}`;
    }
    url = `https://www.linkedin.com/jobs/search/?${query}`;
  }
  // La misma búsqueda guardada dos veces solo gasta lecturas de Apify sin traer nada nuevo.
  const existing = await db()`select 1 from searches where kind = ${kind} and url = ${url} limit 1`;
  if (existing.length > 0) throw new UserError(`"${label}" is already in your saved searches.`);
  await db()`insert into searches (kind, label, url) values (${kind}, ${label}, ${url})`;
}

/** Búsquedas de partida para Clients: vacantes que delatan la necesidad en los mercados objetivo. */
const SUGGESTED_CLIENT_SEARCHES: { keywords: string; location: string; posted: Posted }[] = [
  ...["Panama", "Ecuador", "El Salvador"].flatMap((location) =>
    ["automatización de procesos", "inteligencia artificial", "operaciones"].map((keywords) => ({
      keywords,
      location,
      posted: "month" as const,
    })),
  ),
  { keywords: "AI automation", location: "United States", posted: "week" },
  { keywords: "bilingual operations", location: "United States", posted: "week" },
];

/** Guarda las búsquedas sugeridas que aún no existan. */
export async function addSuggestedSearches(): Promise<void> {
  const existing = new Set((await listSearches("clients")).map((search) => search.label));
  for (const search of SUGGESTED_CLIENT_SEARCHES) {
    if (!existing.has(`${search.keywords} · ${search.location}`)) {
      await createSearch("clients", { ...search, url: "" });
    }
  }
}

export async function deleteSearch(id: number): Promise<void> {
  await db()`delete from searches where id = ${id}`;
}

/* ───────────── Scans ───────────── */

export async function latestScan(kind: ScanKind): Promise<Scan | null> {
  const rows = (await db()`
    select id, run_id, dataset_id, status, found, added, created_at::text as created_at
    from scans where kind = ${kind} order by id desc limit 1
  `) as Scan[];
  return rows[0] ?? null;
}

type Item = Record<string, unknown>;

function str(item: Item, key: string): string | null {
  const value = item[key];
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number") return String(value);
  return null;
}

function toJob(item: Item): NewJob | null {
  const title = str(item, "title");
  const url = str(item, "link");
  if (!title || !url) return null;
  return {
    source: "linkedin",
    externalId: str(item, "id"),
    url,
    title,
    company: str(item, "companyName"),
    location: str(item, "location"),
    description: str(item, "descriptionText"),
    postedOn: str(item, "postedAt"),
  };
}

function toLead(item: Item): NewLead | null {
  const company = str(item, "companyName");
  if (!company) return null;
  const employees = Number(item.companyEmployeesCount);
  return {
    company,
    location: str(item, "location"),
    website: str(item, "companyWebsite"),
    linkedinUrl: str(item, "companyLinkedinUrl"),
    industry: str(item, "industries"),
    employees: Number.isFinite(employees) && employees > 0 ? Math.round(employees) : null,
    about: str(item, "companyDescription"),
    signal: str(item, "title"),
    signalUrl: str(item, "link"),
    signalDetail: str(item, "descriptionText"),
    contactName: str(item, "jobPosterName"),
    contactTitle: str(item, "jobPosterTitle"),
    contactUrl: str(item, "jobPosterProfileUrl"),
  };
}

/**
 * Revisa una ejecución esperando hasta `seconds`. Si terminó, guarda lo nuevo y
 * analiza una primera tanda; si no, queda en curso para revisarla después.
 */
async function collect(kind: ScanKind, scan: Scan, seconds: number): Promise<void> {
  const sql = db();
  let run = await waitForRun(scan.run_id, 0);
  for (let waited = 0; run.status === "READY" || run.status === "RUNNING"; waited += 45) {
    if (waited >= seconds) return;
    run = await waitForRun(scan.run_id, 45);
  }
  if (run.status !== "SUCCEEDED") {
    await sql`update scans set status = 'failed' where id = ${scan.id}`;
    throw new UserError(`The Apify run ended as ${run.status}. Open it in the Apify console to see why.`);
  }

  const items = await datasetItems(scan.dataset_id);
  const added =
    kind === "jobs"
      ? await addJobs(items.map(toJob).filter((job): job is NewJob => job !== null))
      : await addLeads(items.map(toLead).filter((lead): lead is NewLead => lead !== null));
  await sql`update scans set status = 'done', found = ${items.length}, added = ${added} where id = ${scan.id}`;

  if (added > 0) await (kind === "jobs" ? analyzePendingJobs(8) : analyzePendingLeads(16));
}

/** Lanza una ejecución con todas las búsquedas guardadas, o retoma la que esté en curso. */
export async function runScan(kind: ScanKind): Promise<void> {
  const current = await latestScan(kind);
  if (current?.status === "running") return collect(kind, current, WAIT_SECONDS);

  const searches = await listSearches(kind);
  if (searches.length === 0) throw new UserError("Add at least one search before scanning.");

  const run = await startJobsRun(
    searches.map((search) => search.url),
    // Los datos de la empresa solo hacen falta para calificar prospectos.
    { limit: LIMIT_PER_SEARCH, companies: kind === "clients" },
  );
  await db()`insert into scans (kind, run_id, dataset_id) values (${kind}, ${run.id}, ${run.defaultDatasetId})`;
  const scan = await latestScan(kind);
  if (scan) await collect(kind, scan, WAIT_SECONDS);
}
