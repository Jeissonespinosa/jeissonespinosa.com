import "server-only";
import { UserError } from "./data";

const API = "https://api.apify.com/v2";
/** Actor de Apify que lee resultados de búsqueda de empleos de LinkedIn. */
const ACTOR = "curious_coder~linkedin-jobs-scraper";

export type ApifyRun = { id: string; defaultDatasetId: string; status: string };

function token(): string {
  const value = process.env.APIFY_TOKEN;
  if (!value) throw new UserError("APIFY_TOKEN is not set. Add it to the environment variables to run scans.");
  return value;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new UserError(`Apify answered ${response.status}: ${detail}`);
  }
  return (await response.json()) as T;
}

/** Lanza el actor con las URLs de búsqueda dadas. No espera a que termine. */
export async function startJobsRun(urls: string[], options: { limit: number; companies: boolean }): Promise<ApifyRun> {
  const result = await call<{ data: ApifyRun }>(`/acts/${ACTOR}/runs`, {
    method: "POST",
    body: JSON.stringify({
      urls,
      datePosted: "anyTime", // el filtro de fecha ya va en cada URL (f_TPR)
      companyIds: [],
      under10Applicants: false,
      autoConvertToAiSearch: true,
      scrapeCompany: options.companies,
      limitPerSource: options.limit,
      splitByLocation: false,
    }),
  });
  return result.data;
}

/** Estado de una ejecución, esperando hasta `seconds` a que termine (máximo 60 por llamada). */
export async function waitForRun(runId: string, seconds: number): Promise<ApifyRun> {
  const wait = Math.max(0, Math.min(60, Math.round(seconds)));
  const result = await call<{ data: ApifyRun }>(`/actor-runs/${runId}?waitForFinish=${wait}`);
  return result.data;
}

export async function datasetItems(datasetId: string): Promise<Record<string, unknown>[]> {
  const items = await call<unknown>(`/datasets/${datasetId}/items?clean=true&format=json`);
  return Array.isArray(items)
    ? items.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    : [];
}
