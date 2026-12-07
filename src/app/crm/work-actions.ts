"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/crm/auth";
import { UserError } from "@/lib/crm/data";
import {
  JOB_STATUSES,
  addJobs,
  analyzePendingJobs,
  archiveResume,
  createResume,
  resetAnalysis,
  saveResumeData,
  setJobStatus,
  tailorResume,
  type JobStatus,
} from "@/lib/crm/work";

const JOBS = "/crm/work/jobs";
const RESUMES = "/crm/work/resumes";

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Vuelve a la lista de ofertas conservando los filtros; nunca a una URL externa. */
function backToJobs(form: FormData): string {
  const path = text(form, "back");
  return /^\/crm\/work\/jobs(\?[\w\-=&]*)?$/.test(path) ? path : JOBS;
}

/** Ejecuta la mutación y vuelve a la página; los errores de negocio se muestran en ?e=. */
async function mutate(path: string, run: () => Promise<void>): Promise<never> {
  await requireSession();
  let error: string | null = null;
  try {
    await run();
  } catch (caught) {
    if (!(caught instanceof UserError)) throw caught;
    error = caught.message;
  }
  revalidatePath("/crm/work", "layout");
  if (error) redirect(`${path}${path.includes("?") ? "&" : "?"}e=${encodeURIComponent(error)}`);
  redirect(path);
}

export async function createResumeAction(form: FormData) {
  await mutate(RESUMES, () => createResume(text(form, "name"), text(form, "focus"), text(form, "url") || null));
}

export async function archiveResumeAction(form: FormData) {
  await mutate(RESUMES, async () => {
    const id = Number(text(form, "id"));
    if (Number.isInteger(id) && id > 0) await archiveResume(id);
  });
}

export async function saveResumeAction(form: FormData) {
  const id = Number(text(form, "id"));
  const valid = Number.isInteger(id) && id > 0;
  await mutate(valid ? `${RESUMES}/${id}` : RESUMES, async () => {
    if (!valid) return;
    // No se recorta el JSON: los espacios dentro de los textos son contenido.
    const data = form.get("data");
    await saveResumeData(id, typeof data === "string" ? data : "");
  });
}

/** Crea la hoja de vida ajustada a una oferta o prospecto y abre su vista previa. */
export async function tailorResumeAction(form: FormData) {
  await requireSession();
  const source = text(form, "source") === "lead" ? "lead" : "job";
  let path: string;
  try {
    path = `${RESUMES}/${await tailorResume(source, Number(text(form, "id")))}`;
  } catch (caught) {
    if (!(caught instanceof UserError)) throw caught;
    path = `${source === "lead" ? "/crm/clients/leads" : JOBS}?e=${encodeURIComponent(caught.message)}`;
  }
  revalidatePath("/crm/work", "layout");
  redirect(path);
}

export async function addJobAction(form: FormData) {
  await mutate(JOBS, async () => {
    const url = text(form, "url");
    const title = text(form, "title");
    if (!/^https?:\/\//i.test(url)) throw new UserError("Paste the full link to the posting (https://…).");
    if (!title) throw new UserError("Add the job title.");
    const added = await addJobs([
      {
        source: /linkedin\.com/i.test(url) ? "linkedin" : "manual",
        url,
        title,
        company: text(form, "company"),
        location: text(form, "location"),
        description: text(form, "description"),
      },
    ]);
    if (added === 0) throw new UserError("That posting is already in the list.");
    await analyzePendingJobs(1);
  });
}

export async function setJobStatusAction(form: FormData) {
  await mutate(backToJobs(form), async () => {
    const id = Number(text(form, "id"));
    const status = text(form, "status") as JobStatus;
    if (Number.isInteger(id) && id > 0 && JOB_STATUSES.includes(status)) await setJobStatus(id, status);
  });
}

export async function analyzeJobsAction() {
  await mutate(JOBS, async () => {
    await analyzePendingJobs(15);
  });
}

export async function rematchJobsAction() {
  await mutate(JOBS, async () => {
    await resetAnalysis();
    await analyzePendingJobs(15);
  });
}
