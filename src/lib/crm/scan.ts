import "server-only";
import { datasetItems, startJobsRun, waitForRun } from "./apify";
import { UserError } from "./data";
import { db } from "./db";
import { addJobs, analyzePendingJobs, type NewJob } from "./work";

// Hoy solo hay búsquedas de ofertas de trabajo; `kind` se conserva en las tablas por si se suman otras.
export const SCAN_KINDS = ["jobs"] as const;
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
export const POSTED = { day: "r86400", week: "r604800" } as const;
export type Posted = keyof typeof POSTED;

/** Cuántas publicaciones se leen por búsqueda en cada ejecución. */
const LIMIT_PER_SEARCH = 25;
/** Las ofertas publicadas hace más días que esto no se guardan, venga la búsqueda como venga. */
export const MAX_AGE_DAYS = 7;
/** Cuánto espera una acción a que Apify termine antes de dejar la ejecución en curso. */
const WAIT_SECONDS = 180;
/** Tiempo total que una acción puede usar entre esperar a Apify y analizar, con margen bajo los 300 s. */
const ACTION_BUDGET_MS = 250_000;

/* ───────────── Searches ───────────── */

export async function listSearches(kind: ScanKind): Promise<Search[]> {
  return (await db()`select id, label, url from searches where kind = ${kind} order by id`) as Search[];
}

export async function createSearch(
  kind: ScanKind,
  input: { keywords: string; location: string; posted: Posted; remote?: boolean; url: string },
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
    if (input.remote) {
      query.set("f_WT", "2"); // filtro de LinkedIn: solo remoto
      label = `${label} · Remote`;
    }
    url = `https://www.linkedin.com/jobs/search/?${query}`;
  }
  // La misma búsqueda guardada dos veces solo gasta lecturas de Apify sin traer nada nuevo.
  const existing = await db()`select 1 from searches where kind = ${kind} and url = ${url} limit 1`;
  if (existing.length > 0) throw new UserError(`"${label}" is already in your saved searches.`);
  await db()`insert into searches (kind, label, url) values (${kind}, ${label}, ${url})`;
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
    contactName: str(item, "jobPosterName"),
    contactTitle: str(item, "jobPosterTitle"),
    contactUrl: str(item, "jobPosterProfileUrl"),
  };
}

/** Publicada dentro de la ventana permitida. Sin fecha se acepta: la búsqueda ya filtra por fecha. */
export function isRecent(postedOn: string | null | undefined): boolean {
  if (!postedOn || !/^\d{4}-\d{2}-\d{2}/.test(postedOn)) return true;
  const age = Date.now() - new Date(`${postedOn.slice(0, 10)}T00:00:00Z`).getTime();
  return age <= (MAX_AGE_DAYS + 1) * 86_400_000; // un día de margen por zonas horarias
}

/**
 * Revisa una ejecución esperando hasta `seconds`. Si terminó, guarda lo nuevo y
 * analiza una primera tanda; si no, queda en curso para revisarla después.
 */
async function collect(scan: Scan, seconds: number): Promise<void> {
  const sql = db();
  const started = Date.now();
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
  const jobs = items.map(toJob).filter((job): job is NewJob => job !== null && isRecent(job.postedOn));
  const added = await addJobs(jobs);
  await sql`update scans set status = 'done', found = ${items.length}, added = ${added} where id = ${scan.id}`;

  // Se analiza lo que quepa en el tiempo de la función (300 s); el resto queda en "Analyze pending".
  if (added > 0) await analyzePendingJobs(120, started + ACTION_BUDGET_MS);
}

/** Lanza una ejecución con todas las búsquedas guardadas, o retoma la que esté en curso. */
export async function runScan(kind: ScanKind): Promise<void> {
  const current = await latestScan(kind);
  if (current?.status === "running") return collect(current, WAIT_SECONDS);

  const searches = await listSearches(kind);
  if (searches.length === 0) throw new UserError("Add at least one search before scanning.");

  const run = await startJobsRun(
    searches.map((search) => search.url),
    // Con los datos de la empresa el actor también trae a quien publicó la vacante, cuando LinkedIn lo muestra.
    { limit: LIMIT_PER_SEARCH, companies: true },
  );
  await db()`insert into scans (kind, run_id, dataset_id) values (${kind}, ${run.id}, ${run.defaultDatasetId})`;
  const scan = await latestScan(kind);
  if (scan) await collect(scan, WAIT_SECONDS);
}
