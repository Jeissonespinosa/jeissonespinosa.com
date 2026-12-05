"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { login, logout, requireSession } from "@/lib/crm/auth";
import { sendCobro } from "@/lib/crm/cobro";
import {
  SETTING_KEYS,
  UserError,
  archiveAccount,
  archiveDebt,
  createAccount,
  createDebt,
  createInvoice,
  createTransaction,
  deleteInvoice,
  deleteTransaction,
  getInvoice,
  getSettings,
  payInvoice,
  setSetting,
  type Account,
  type TxType,
} from "@/lib/crm/data";
import { parseAmount, todayBogota, type Currency } from "@/lib/crm/format";

/* ───────────── Utilidades ───────────── */

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function id(form: FormData, name: string): number | null {
  const value = Number(text(form, name));
  return Number.isInteger(value) && value > 0 ? value : null;
}

/** Ruta interna del CRM a la que volver; nunca una URL externa. */
function backPath(form: FormData, fallback: string): string {
  const path = text(form, "back");
  return /^\/crm(\/[\w\-/]*)?(\?[\w\-=&]*)?$/.test(path) ? path : fallback;
}

/**
 * Ejecuta la mutación y vuelve a la página. Los errores de negocio se muestran
 * en la página como aviso (?e=); los inesperados suben al límite de error.
 */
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
  if (error) {
    const separator = path.includes("?") ? "&" : "?";
    redirect(`${path}${separator}e=${encodeURIComponent(error)}`);
  }
  redirect(path);
}

function requireAmount(raw: string, what = "The amount"): number {
  const amount = parseAmount(raw);
  if (amount === null) throw new UserError(`${what} is not a valid number.`);
  return amount;
}

/* ───────────── Sesión ───────────── */

export type LoginState = { error: string } | undefined;

export async function loginAction(_state: LoginState, form: FormData): Promise<LoginState> {
  const forwarded = (await headers()).get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0].trim() || "desconocida";
  const result = await login(text(form, "user"), text(form, "password"), ip);
  if (!result.ok) return { error: result.error };
  redirect("/crm");
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/crm/login");
}

/* ───────────── Movimientos ───────────── */

export async function createTransactionAction(form: FormData): Promise<void> {
  await mutate(backPath(form, "/crm/finanzas/movimientos"), async () => {
    const type = text(form, "type") as TxType;
    // En un gasto el origen puede ser una cuenta ("a:3") o una deuda/tarjeta ("d:1").
    const [originKind, originId] = text(form, "origin").split(":");
    const origin = Number(originId) || null;
    const toAmount = text(form, "to_amount");

    await createTransaction({
      date: text(form, "date") || todayBogota(),
      type,
      amount: requireAmount(text(form, "amount")),
      account_id: originKind === "a" ? origin : null,
      debt_id: type === "pago_deuda" ? id(form, "debt") : originKind === "d" ? origin : null,
      to_account_id: id(form, "to_account"),
      to_amount: toAmount ? requireAmount(toAmount, "The amount received") : null,
      category: text(form, "category"),
      description: text(form, "description"),
    });
  });
}

export async function deleteTransactionAction(form: FormData): Promise<void> {
  await mutate(backPath(form, "/crm/finanzas/movimientos"), async () => {
    const txId = id(form, "id");
    if (txId) await deleteTransaction(txId);
  });
}

/* ───────────── Cuentas y deudas ───────────── */

export async function createAccountAction(form: FormData): Promise<void> {
  await mutate("/crm/finanzas/cuentas", async () => {
    const name = text(form, "name");
    if (!name) throw new UserError("The account needs a name.");
    const opening = text(form, "opening_balance");
    await createAccount({
      name,
      kind: text(form, "kind") as Account["kind"],
      currency: text(form, "currency") as Currency,
      opening_balance: opening ? requireAmount(opening, "The opening balance") : 0,
    });
  });
}

export async function createDebtAction(form: FormData): Promise<void> {
  await mutate("/crm/finanzas/cuentas", async () => {
    const name = text(form, "name");
    if (!name) throw new UserError("The debt needs a name.");
    const minimum = text(form, "min_payment");
    const rate = Number(text(form, "rate_ea").replace(",", ".")) || 0;
    const dueDay = Number(text(form, "due_day")) || null;
    await createDebt({
      name,
      opening_balance: requireAmount(text(form, "opening_balance"), "The debt balance"),
      rate_ea: rate,
      min_payment: minimum ? requireAmount(minimum, "The minimum payment") : null,
      due_day: dueDay,
      notes: text(form, "notes") || null,
    });
  });
}

export async function archiveAccountAction(form: FormData): Promise<void> {
  await mutate("/crm/finanzas/cuentas", async () => {
    const accountId = id(form, "id");
    if (accountId) await archiveAccount(accountId);
  });
}

export async function archiveDebtAction(form: FormData): Promise<void> {
  await mutate("/crm/finanzas/cuentas", async () => {
    const debtId = id(form, "id");
    if (debtId) await archiveDebt(debtId);
  });
}

/* ───────────── Cuentas de cobro ───────────── */

export async function createInvoiceAction(form: FormData): Promise<void> {
  await mutate("/crm/finanzas/cobros", async () => {
    await createInvoice({
      client_name: text(form, "client_name"),
      client_doc: text(form, "client_doc"),
      client_email: text(form, "client_email"),
      concept: text(form, "concept"),
      amount: requireAmount(text(form, "amount"), "The invoice amount"),
      currency: text(form, "currency") as Currency,
      issued_on: text(form, "issued_on") || todayBogota(),
      due_on: text(form, "due_on") || null,
    });
  });
}

export async function sendInvoiceAction(form: FormData): Promise<void> {
  await mutate(backPath(form, "/crm/finanzas/cobros"), async () => {
    const invoice = await getInvoice(id(form, "id") ?? 0);
    if (!invoice) throw new UserError("That invoice doesn't exist.");
    await sendCobro(invoice, await getSettings());
  });
}

export async function payInvoiceAction(form: FormData): Promise<void> {
  await mutate(backPath(form, "/crm/finanzas/cobros"), async () => {
    const accountId = id(form, "account");
    if (!accountId) throw new UserError("Choose the account the payment went into.");
    await payInvoice(id(form, "id") ?? 0, accountId, text(form, "date") || todayBogota());
  });
}

export async function deleteInvoiceAction(form: FormData): Promise<void> {
  await mutate("/crm/finanzas/cobros", async () => {
    const invoiceId = id(form, "id");
    if (invoiceId) await deleteInvoice(invoiceId);
  });
}

/* ───────────── Ajustes ───────────── */

export async function saveSettingsAction(form: FormData): Promise<void> {
  await mutate("/crm/finanzas/ajustes", async () => {
    const trm = Number(text(form, "trm").replace(",", "."));
    const goal = Number(text(form, "goal_usd"));
    if (!(trm > 0)) throw new UserError("The TRM must be a number greater than zero.");
    if (!(goal > 0)) throw new UserError("The goal must be a number greater than zero.");
    for (const key of SETTING_KEYS) {
      const value = key === "trm" ? String(trm) : key === "goal_usd" ? String(goal) : text(form, key);
      await setSetting(key, value);
    }
  });
}

/** Trae la TRM vigente publicada por la Superfinanciera (datos.gov.co). */
export async function refreshTrmAction(): Promise<void> {
  await mutate("/crm/finanzas/ajustes", async () => {
    const response = await fetch(
      "https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=1&$order=vigenciadesde%20DESC",
      { cache: "no-store" },
    ).catch(() => null);
    const rows = response?.ok ? ((await response.json()) as { valor?: string }[]) : [];
    const trm = Number(rows[0]?.valor);
    if (!(trm > 0)) throw new UserError("Couldn't fetch the official TRM. Enter it manually.");
    await setSetting("trm", String(trm));
  });
}
