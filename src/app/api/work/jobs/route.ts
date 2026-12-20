import { timingSafeEqual } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { isRecent } from "@/lib/crm/scan";
import { addJobs, analyzePendingJobs, type NewJob } from "@/lib/crm/work";

export const maxDuration = 300;

function authorized(request: NextRequest): boolean {
  const secret = process.env.WORK_INGEST_SECRET;
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!secret) return false;
  const expected = Buffer.from(secret);
  const received = Buffer.from(token);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

type Raw = Record<string, unknown>;

/** First non-empty string among the given keys. Scrapers name the same field in different ways. */
function pick(item: Raw, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = item[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return null;
}

function toJob(item: Raw): NewJob | null {
  const title = pick(item, "title", "jobTitle", "position", "name");
  const url = pick(item, "url", "link", "jobUrl", "applyUrl", "jobLink");
  if (!title || !url) return null;
  return {
    source: pick(item, "source") ?? "linkedin",
    externalId: pick(item, "id", "jobId", "externalId"),
    url,
    title,
    company: pick(item, "company", "companyName", "organization"),
    location: pick(item, "location", "place", "jobLocation"),
    description: pick(item, "description", "descriptionText", "jobDescription", "text"),
    postedOn: pick(item, "postedAt", "publishedAt", "postedDate", "date", "listedAt"),
    contactName: pick(item, "jobPosterName", "contactName", "recruiterName"),
    contactTitle: pick(item, "jobPosterTitle", "contactTitle", "recruiterTitle"),
    contactUrl: pick(item, "jobPosterProfileUrl", "contactUrl", "recruiterUrl"),
  };
}

/**
 * Entrada de ofertas de trabajo desde una automatización externa (n8n, Apify).
 * URL: https://<dominio>/api/work/jobs?token=<WORK_INGEST_SECRET>
 * Cuerpo: un arreglo de ofertas o { "jobs": [...] }.
 */
export async function POST(request: NextRequest) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const list = Array.isArray(body) ? body : body && typeof body === "object" ? (body as Raw).jobs : null;
  if (!Array.isArray(list)) {
    return Response.json({ error: 'Send a JSON array of postings or { "jobs": [...] }.' }, { status: 400 });
  }

  const jobs = list
    .filter((item): item is Raw => Boolean(item) && typeof item === "object")
    .map(toJob)
    // Misma regla que las búsquedas guardadas: solo ofertas de la última semana.
    .filter((job): job is NewJob => job !== null && isRecent(job.postedOn));
  const added = await addJobs(jobs.slice(0, 500));

  // El análisis con Claude corre después de responder, para que el scraper no espere.
  if (added > 0) {
    after(async () => {
      try {
        await analyzePendingJobs(120, Date.now() + 240_000);
      } catch (error) {
        console.error("[work] analysis failed", error);
      }
    });
  }

  return Response.json({ received: list.length, valid: jobs.length, added });
}
