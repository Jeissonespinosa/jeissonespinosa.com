"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/crm/auth";
import { LEAD_STATUSES, analyzePendingLeads, setLeadStatus, type LeadStatus } from "@/lib/crm/clients";
import { UserError } from "@/lib/crm/data";
import { POSTED, SCAN_KINDS, addSuggestedSearches, createSearch, deleteSearch, runScan, type Posted, type ScanKind } from "@/lib/crm/scan";

const HOME: Record<ScanKind, string> = { jobs: "/crm/work/jobs", clients: "/crm/clients/leads" };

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
      url: text(form, "url"),
    });
  });
}

export async function addSuggestedSearchesAction() {
  await mutate(HOME.clients, addSuggestedSearches);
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

export async function setLeadStatusAction(form: FormData) {
  const status = text(form, "status") as LeadStatus;
  const back = text(form, "back");
  const path = /^\/crm\/clients\/leads(\?[\w\-=&]*)?$/.test(back) ? back : HOME.clients;
  await mutate(path, async () => {
    const id = Number(text(form, "id"));
    if (Number.isInteger(id) && id > 0 && LEAD_STATUSES.includes(status)) await setLeadStatus(id, status);
  });
}

export async function analyzeLeadsAction() {
  await mutate(HOME.clients, async () => {
    await analyzePendingLeads(24);
  });
}
