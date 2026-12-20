"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/crm/auth";
import { UserError } from "@/lib/crm/data";
import { POSTED, SCAN_KINDS, createSearch, deleteSearch, runScan, type Posted, type ScanKind } from "@/lib/crm/scan";

const HOME: Record<ScanKind, string> = { jobs: "/crm/work/jobs" };

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function kindOf(form: FormData): ScanKind {
  const kind = text(form, "kind") as ScanKind;
  return SCAN_KINDS.includes(kind) ? kind : "jobs";
}

async function mutate(path: string, run: () => Promise<void>): Promise<never> {
  await requireSession();
  let error: string | null = null;
  try {
    await run();
  } catch (caught) {
    if (!(caught instanceof UserError)) throw caught;
    error = caught.message;
  }
  revalidatePath("/crm", "layout");
  if (error) redirect(`${path}${path.includes("?") ? "&" : "?"}e=${encodeURIComponent(error)}`);
  redirect(path);
}

export async function createSearchAction(form: FormData) {
  const kind = kindOf(form);
  await mutate(HOME[kind], () => {
    const posted = text(form, "posted") as Posted;
    return createSearch(kind, {
      keywords: text(form, "keywords"),
      location: text(form, "location"),
      posted: posted in POSTED ? posted : "week",
      remote: text(form, "remote") === "1",
      url: text(form, "url"),
    });
  });
}

export async function deleteSearchAction(form: FormData) {
  const kind = kindOf(form);
  await mutate(HOME[kind], async () => {
    const id = Number(text(form, "id"));
    if (Number.isInteger(id) && id > 0) await deleteSearch(id);
  });
}

export async function scanAction(form: FormData) {
  const kind = kindOf(form);
  await mutate(HOME[kind], () => runScan(kind));
}
