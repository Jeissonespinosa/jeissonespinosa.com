import "server-only";
import { db } from "./db";
import type { Currency } from "./format";

/* ───────────── Tipos ───────────── */

export type Account = {
  id: number;
  name: string;
  kind: "efectivo" | "banco" | "billetera" | "inversion";
  currency: Currency;
  opening_balance: number;
  balance: number;
};

export type Debt = {
  id: number;
  name: string;
  opening_balance: number;
  rate_ea: number;
  min_payment: number | null;
  due_day: number | null;
  notes: string | null;
  balance: number;
};

export type TxType = "ingreso" | "gasto" | "transferencia" | "pago_deuda";

export type Transaction = {
  id: number;
  date: string;
  type: TxType;
  amount: number;
  to_amount: number | null;
  currency: Currency;
  category: string | null;
  description: string | null;
  source: "web" | "whatsapp";
  account: string | null;
  to_account: string | null;
  debt: string | null;
};

export type NewTransaction = {
  date: string;
  type: TxType;
  amount: number;
  account_id?: number | null;
  to_account_id?: number | null;
  to_amount?: number | null;
  debt_id?: number | null;
  category?: string | null;
  description?: string | null;
  source?: "web" | "whatsapp";
};

export type Invoice = {
  id: number;
  number: number;
  client_name: string;
  client_doc: string | null;
  client_email: string | null;
  concept: string;
  amount: number;
  currency: Currency;
  issued_on: string;
  due_on: string | null;
  status: "borrador" | "enviada" | "pagada";
  sent_at: string | null;
  paid_at: string | null;
};

export type NewInvoice = Pick<Invoice, "client_name" | "concept" | "amount" | "currency" | "issued_on"> &
  Partial<Pick<Invoice, "client_doc" | "client_email" | "due_on">>;

export type Settings = {
  trm: number;
  goal_usd: number;
  issuer_name: string;
  issuer_doc: string;
  issuer_city: string;
  issuer_phone: string;
  issuer_email: string;
  issuer_payment: string;
};

export const SETTING_KEYS = [
  "trm",
  "goal_usd",
  "issuer_name",
  "issuer_doc",
  "issuer_city",
  "issuer_phone",
  "issuer_email",
  "issuer_payment",
] as const;

/** Error con mensaje apto para mostrar al usuario (formulario o WhatsApp). */
export class UserError extends Error {}

/* ───────────── Ajustes ───────────── */

export async function getSettings(): Promise<Settings> {
  const rows = (await db()`select key, value from settings`) as { key: string; value: string }[];
  const map = new Map(rows.map((row) => [row.key, row.value]));
  return {
    trm: Number(map.get("trm")) || 4000,
    goal_usd: Number(map.get("goal_usd")) || 100000,
    issuer_name: map.get("issuer_name") ?? "",
    issuer_doc: map.get("issuer_doc") ?? "",
    issuer_city: map.get("issuer_city") ?? "",
    issuer_phone: map.get("issuer_phone") ?? "",
    issuer_email: map.get("issuer_email") ?? "",
    issuer_payment: map.get("issuer_payment") ?? "",
  };
}

export async function setSetting(key: (typeof SETTING_KEYS)[number], value: string): Promise<void> {
  await db()`
    insert into settings (key, value) values (${key}, ${value})
    on conflict (key) do update set value = excluded.value
  `;
}

/* ───────────── Cuentas y deudas ───────────── */

export async function listAccounts(): Promise<Account[]> {
  return (await db()`
    select a.id, a.name, a.kind, a.currency, a.opening_balance::float8 as opening_balance,
      (a.opening_balance
        + coalesce((select sum(t.amount) from transactions t where t.account_id = a.id and t.type = 'ingreso'), 0)
        - coalesce((select sum(t.amount) from transactions t where t.account_id = a.id and t.type <> 'ingreso'), 0)
        + coalesce((select sum(coalesce(t.to_amount, t.amount)) from transactions t where t.to_account_id = a.id), 0)
      )::float8 as balance
    from accounts a
    where not a.archived
    order by a.currency, a.name
  `) as Account[];
}

export async function listDebts(): Promise<Debt[]> {
  return (await db()`
    select d.id, d.name, d.opening_balance::float8 as opening_balance, d.rate_ea::float8 as rate_ea,
      d.min_payment::float8 as min_payment, d.due_day, d.notes,
      (d.opening_balance
        + coalesce((select sum(t.amount) from transactions t where t.debt_id = d.id and t.type = 'gasto'), 0)
        - coalesce((select sum(t.amount) from transactions t where t.debt_id = d.id and t.type = 'pago_deuda'), 0)
      )::float8 as balance
    from debts d
    where not d.archived
    order by d.rate_ea desc, d.name
  `) as Debt[];
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}

export async function createAccount(input: {
  name: string;
  kind: Account["kind"];
  currency: Currency;
  opening_balance: number;
}): Promise<void> {
  try {
    await db()`
      insert into accounts (name, kind, currency, opening_balance)
      values (${input.name}, ${input.kind}, ${input.currency}, ${input.opening_balance})
    `;
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserError(`An account named "${input.name}" already exists.`);
    throw error;
  }
}

export async function createDebt(input: {
  name: string;
  opening_balance: number;
  rate_ea: number;
  min_payment: number | null;
  due_day: number | null;
  notes: string | null;
}): Promise<void> {
  try {
    await db()`
      insert into debts (name, opening_balance, rate_ea, min_payment, due_day, notes)
      values (${input.name}, ${input.opening_balance}, ${input.rate_ea}, ${input.min_payment},
              ${input.due_day}, ${input.notes})
    `;
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserError(`A debt named "${input.name}" already exists.`);
    throw error;
  }
}

export async function archiveAccount(id: number): Promise<void> {
  await db()`update accounts set archived = true where id = ${id}`;
}

export async function archiveDebt(id: number): Promise<void> {
  await db()`update debts set archived = true where id = ${id}`;
}

/* ───────────── Movimientos ───────────── */

export async function listTransactions(options: { month?: string; limit?: number } = {}): Promise<Transaction[]> {
  const month = options.month ?? null;
  const limit = options.limit ?? 500;
  return (await db()`
    select t.id, to_char(t.date, 'YYYY-MM-DD') as date, t.type, t.amount::float8 as amount,
      t.to_amount::float8 as to_amount, coalesce(a.currency, 'COP') as currency,
      t.category, t.description, t.source,
      a.name as account, ta.name as to_account, d.name as debt
    from transactions t
    left join accounts a on a.id = t.account_id
    left join accounts ta on ta.id = t.to_account_id
    left join debts d on d.id = t.debt_id
    where (${month}::text is null or to_char(t.date, 'YYYY-MM') = ${month})
    order by t.date desc, t.id desc
    limit ${limit}
  `) as Transaction[];
}

/** Valida la forma del movimiento según su tipo y lo guarda. Devuelve el id. */
export async function createTransaction(input: NewTransaction): Promise<number> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new UserError("The date is not valid.");
  if (!(input.amount > 0)) throw new UserError("The amount must be greater than zero.");

  const account_id = input.account_id ?? null;
  let to_account_id = input.to_account_id ?? null;
  let to_amount = input.to_amount ?? null;
  let debt_id = input.debt_id ?? null;
  switch (input.type) {
    case "ingreso":
      if (!account_id) throw new UserError("An income needs the account the money goes into.");
      to_account_id = to_amount = debt_id = null;
      break;
    case "gasto":
      if (Boolean(account_id) === Boolean(debt_id)) {
        throw new UserError("An expense is paid either from an account or with a card/debt, not both.");
      }
      to_account_id = to_amount = null;
      break;
    case "transferencia":
      if (!account_id || !to_account_id) throw new UserError("A transfer needs a source and a destination account.");
      if (account_id === to_account_id) throw new UserError("The source and the destination can't be the same account.");
      debt_id = null;
      break;
    case "pago_deuda":
      if (!account_id || !debt_id) throw new UserError("A debt payment needs the source account and the debt.");
      to_account_id = to_amount = null;
      break;
  }

  const [row] = (await db()`
    insert into transactions
      (date, type, amount, account_id, to_account_id, to_amount, debt_id, category, description, source)
    values
      (${input.date}, ${input.type}, ${input.amount}, ${account_id}, ${to_account_id}, ${to_amount}, ${debt_id},
       ${input.category?.trim() || null}, ${input.description?.trim() || null}, ${input.source ?? "web"})
    returning id
  `) as { id: number }[];
  return row.id;
}

export async function deleteTransaction(id: number): Promise<boolean> {
  const rows = await db()`delete from transactions where id = ${id} returning id`;
  return rows.length > 0;
}

/* ───────────── Resumen ───────────── */

export type MonthSummary = {
  month: string;
  income: number;
  expenses: number;
  savings: number;
  savingsRate: number | null;
  byCategory: { category: string; total: number }[];
};

/** Ingresos y gastos del mes en COP (lo que está en USD se convierte con la TRM guardada). */
export async function monthSummary(month: string, trm: number): Promise<MonthSummary> {
  const rows = (await db()`
    select t.type, coalesce(t.category, 'Sin categoría') as category,
      sum(t.amount * case when a.currency = 'USD' then ${trm}::numeric else 1 end)::float8 as total
    from transactions t
    left join accounts a on a.id = t.account_id
    where to_char(t.date, 'YYYY-MM') = ${month} and t.type in ('ingreso', 'gasto')
    group by 1, 2
    order by 3 desc
  `) as { type: "ingreso" | "gasto"; category: string; total: number }[];

  const income = rows.filter((r) => r.type === "ingreso").reduce((sum, r) => sum + r.total, 0);
  const byCategory = rows.filter((r) => r.type === "gasto").map(({ category, total }) => ({ category, total }));
  const expenses = byCategory.reduce((sum, r) => sum + r.total, 0);
  return {
    month,
    income,
    expenses,
    savings: income - expenses,
    savingsRate: income > 0 ? (income - expenses) / income : null,
    byCategory,
  };
}

export type NetWorth = {
  liquidCop: number;
  debtCop: number;
  netCop: number;
  netUsd: number;
  goalUsd: number;
  progress: number;
  monthlyInterestCop: number;
};

export function netWorth(accounts: Account[], debts: Debt[], settings: Settings): NetWorth {
  const liquidCop = accounts.reduce(
    (sum, a) => sum + a.balance * (a.currency === "USD" ? settings.trm : 1),
    0,
  );
  const debtCop = debts.reduce((sum, d) => sum + d.balance, 0);
  const netCop = liquidCop - debtCop;
  const netUsd = netCop / settings.trm;
  // Tasa efectiva anual → mensual equivalente.
  const monthlyInterestCop = debts.reduce(
    (sum, d) => sum + Math.max(d.balance, 0) * (Math.pow(1 + d.rate_ea / 100, 1 / 12) - 1),
    0,
  );
  // Al alcanzar la meta, la siguiente es diez veces mayor: 100.000 → 1.000.000 USD.
  let goalUsd = settings.goal_usd;
  while (netUsd >= goalUsd) goalUsd *= 10;
  return {
    liquidCop,
    debtCop,
    netCop,
    netUsd,
    goalUsd,
    progress: Math.min(Math.max(netUsd / goalUsd, 0), 1),
    monthlyInterestCop,
  };
}

/* ───────────── Cuentas de cobro ───────────── */

const INVOICE_COLUMNS = `
  id, number, client_name, client_doc, client_email, concept, amount::float8 as amount, currency,
  to_char(issued_on, 'YYYY-MM-DD') as issued_on, to_char(due_on, 'YYYY-MM-DD') as due_on,
  status, sent_at::text as sent_at, paid_at::text as paid_at
`;

export async function listInvoices(): Promise<Invoice[]> {
  return (await db().query(`select ${INVOICE_COLUMNS} from invoices order by number desc`)) as Invoice[];
}

export async function getInvoice(id: number): Promise<Invoice | null> {
  const rows = (await db().query(`select ${INVOICE_COLUMNS} from invoices where id = $1`, [id])) as Invoice[];
  return rows[0] ?? null;
}

export async function getInvoiceByNumber(number: number): Promise<Invoice | null> {
  const rows = (await db().query(`select ${INVOICE_COLUMNS} from invoices where number = $1`, [
    number,
  ])) as Invoice[];
  return rows[0] ?? null;
}

export async function createInvoice(input: NewInvoice): Promise<Invoice> {
  if (!(input.amount > 0)) throw new UserError("The invoice amount must be greater than zero.");
  if (!input.client_name.trim() || !input.concept.trim()) {
    throw new UserError("The invoice needs a client and a description.");
  }
  const [row] = (await db()`
    insert into invoices (number, client_name, client_doc, client_email, concept, amount, currency, issued_on, due_on)
    select coalesce(max(number), 0) + 1, ${input.client_name.trim()}, ${input.client_doc?.trim() || null},
      ${input.client_email?.trim() || null}, ${input.concept.trim()}, ${input.amount}, ${input.currency},
      ${input.issued_on}, ${input.due_on || null}
    from invoices
    returning id
  `) as { id: number }[];
  return (await getInvoice(row.id))!;
}

export async function markInvoiceSent(id: number): Promise<void> {
  await db()`update invoices set status = 'enviada', sent_at = now() where id = ${id} and status <> 'pagada'`;
}

/** Marca el cobro como pagado y registra el ingreso en la cuenta indicada. */
export async function payInvoice(id: number, accountId: number, date: string): Promise<void> {
  const invoice = await getInvoice(id);
  if (!invoice) throw new UserError("That invoice doesn't exist.");
  if (invoice.status === "pagada") throw new UserError("That invoice was already marked as paid.");
  const account = (await listAccounts()).find((a) => a.id === accountId);
  if (!account) throw new UserError("That account doesn't exist.");
  if (account.currency !== invoice.currency) {
    throw new UserError(
      `The invoice is in ${invoice.currency} and the account "${account.name}" is in ${account.currency}. ` +
        "Record it in an account with the same currency, then transfer the converted amount.",
    );
  }
  await createTransaction({
    date,
    type: "ingreso",
    amount: invoice.amount,
    account_id: accountId,
    category: "Cliente fijo",
    description: `Invoice #${invoice.number} · ${invoice.client_name}`,
  });
  await db()`update invoices set status = 'pagada', paid_at = now() where id = ${id}`;
}

export async function deleteInvoice(id: number): Promise<void> {
  await db()`delete from invoices where id = ${id} and status = 'borrador'`;
}

/* ───────────── Historial de WhatsApp ───────────── */

/** Guarda el mensaje entrante. Devuelve false si ya se había procesado (reintento del webhook). */
export async function saveIncomingMessage(waId: string, content: string): Promise<boolean> {
  const rows = await db()`
    insert into wa_messages (wa_id, role, content) values (${waId}, 'user', ${content})
    on conflict (wa_id) do nothing
    returning id
  `;
  return rows.length > 0;
}

/** Reemplaza el texto de un mensaje entrante, p. ej. por la transcripción de su audio. */
export async function updateIncomingMessage(waId: string, content: string): Promise<void> {
  await db()`update wa_messages set content = ${content} where wa_id = ${waId}`;
}

export async function saveAssistantMessage(content: string): Promise<void> {
  await db()`insert into wa_messages (role, content) values ('assistant', ${content})`;
}

/** Últimos mensajes de la conversación reciente, del más antiguo al más nuevo. */
export async function recentMessages(limit = 12): Promise<{ role: "user" | "assistant"; content: string }[]> {
  const rows = (await db()`
    select role, content from wa_messages
    where created_at > now() - interval '6 hours'
    order by id desc
    limit ${limit}
  `) as { role: "user" | "assistant"; content: string }[];
  return rows.reverse();
}
