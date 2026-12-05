import type { ReactNode } from "react";
import { deleteTransactionAction } from "@/app/crm/actions";
import type { Transaction } from "@/lib/crm/data";
import { categoryLabel, formatDate, money } from "@/lib/crm/format";

export type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mt-6 mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      {children}
    </div>
  );
}

/** Aviso de error que las acciones devuelven en ?e= */
export function ErrorNotice({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="mb-6 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">
      {message}
    </p>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="section-label mb-4">{children}</h2>;
}

const TYPE_LABEL: Record<Transaction["type"], string> = {
  ingreso: "Income",
  gasto: "Expense",
  transferencia: "Transfer",
  pago_deuda: "Debt payment",
};

function route(tx: Transaction): string {
  if (tx.type === "transferencia") return `${tx.account} → ${tx.to_account}`;
  if (tx.type === "pago_deuda") return `${tx.account} → ${tx.debt}`;
  return tx.account ?? `${tx.debt} (credit)`;
}

export function TxTable({ transactions, back }: { transactions: Transaction[]; back: string }) {
  if (transactions.length === 0) {
    return <p className="text-muted py-6 text-sm">No transactions here yet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="crm-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Transaction</th>
            <th>Account</th>
            <th className="num">Amount</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => {
            const sign = tx.type === "ingreso" ? "+" : tx.type === "gasto" ? "−" : "";
            return (
              <tr key={tx.id}>
                <td className="text-muted whitespace-nowrap">{formatDate(tx.date)}</td>
                <td>
                  <span className="block">{tx.description || (tx.category && categoryLabel(tx.category)) || TYPE_LABEL[tx.type]}</span>
                  <span className="text-muted text-xs">
                    {[TYPE_LABEL[tx.type], tx.description && tx.category ? categoryLabel(tx.category) : null, tx.source === "whatsapp" ? "WhatsApp" : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </td>
                <td className="text-muted whitespace-nowrap">{route(tx)}</td>
                <td className={`num font-medium ${tx.type === "ingreso" ? "text-accent" : ""}`}>
                  {sign}
                  {money(tx.amount, tx.currency)}
                </td>
                <td className="num">
                  <form action={deleteTransactionAction}>
                    <input type="hidden" name="id" value={tx.id} />
                    <input type="hidden" name="back" value={back} />
                    <button
                      type="submit"
                      className="crm-btn crm-btn-quiet"
                      aria-label={`Delete transaction from ${formatDate(tx.date)} for ${money(tx.amount, tx.currency)}`}
                    >
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
