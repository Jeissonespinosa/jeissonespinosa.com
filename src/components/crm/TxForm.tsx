"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { createTransactionAction } from "@/app/crm/actions";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, categoryLabel } from "@/lib/crm/format";

type Option = { id: number; name: string; currency?: string };
type TxType = "gasto" | "ingreso" | "transferencia" | "pago_deuda";

const TYPES: { value: TxType; label: string }[] = [
  { value: "gasto", label: "Expense" },
  { value: "ingreso", label: "Income" },
  { value: "transferencia", label: "Transfer" },
  { value: "pago_deuda", label: "Debt payment" },
];

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="crm-btn" disabled={pending}>
      {pending ? "Saving…" : "Add"}
    </button>
  );
}

export default function TxForm({
  accounts,
  debts,
  today,
  back,
}: {
  accounts: Option[];
  debts: Option[];
  today: string;
  back: string;
}) {
  const [type, setType] = useState<TxType>("gasto");

  if (accounts.length === 0) {
    return (
      <p className="text-muted text-sm">
        To add transactions, first create at least one account in{" "}
        <Link href="/crm/finanzas/cuentas" className="text-fg underline underline-offset-4">
          Accounts and debts
        </Link>
        .
      </p>
    );
  }

  const accountOptions = accounts.map((a) => (
    <option key={a.id} value={`a:${a.id}`}>
      {a.name} ({a.currency})
    </option>
  ));
  const categories = type === "ingreso" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const originLabel = { gasto: "Paid with", ingreso: "Goes into", transferencia: "From", pago_deuda: "From" }[type];

  return (
    // key: al cambiar de tipo se reinician los selects para no arrastrar valores que ya no aplican.
    <form action={createTransactionAction} key={type} className="space-y-4">
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="type" value={type} />

      <div role="radiogroup" aria-label="Transaction type" className="flex flex-wrap gap-1.5">
        {TYPES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={type === value}
            onClick={() => setType(value)}
            className={`min-h-11 rounded-full border px-4 text-sm transition-colors ${
              type === value ? "border-accent bg-accent text-bg" : "border-line text-muted hover:text-fg"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="tx-amount" className="crm-label">
            Amount
          </label>
          <input
            id="tx-amount"
            name="amount"
            className="crm-input"
            inputMode="decimal"
            placeholder="45.000"
            autoComplete="off"
            required
          />
        </div>
        <div>
          <label htmlFor="tx-date" className="crm-label">
            Date
          </label>
          <input id="tx-date" name="date" type="date" className="crm-input" defaultValue={today} required />
        </div>
        <div>
          <label htmlFor="tx-origin" className="crm-label">
            {originLabel}
          </label>
          <select id="tx-origin" name="origin" className="crm-input" required>
            {accountOptions}
            {type === "gasto" &&
              debts.map((d) => (
                <option key={d.id} value={`d:${d.id}`}>
                  {d.name} (credit)
                </option>
              ))}
          </select>
        </div>

        {(type === "gasto" || type === "ingreso") && (
          <div>
            <label htmlFor="tx-category" className="crm-label">
              Category
            </label>
            <select id="tx-category" name="category" className="crm-input">
              {categories.map((c) => (
                <option key={c} value={c}>
                  {categoryLabel(c)}
                </option>
              ))}
            </select>
          </div>
        )}

        {type === "transferencia" && (
          <>
            <div>
              <label htmlFor="tx-to" className="crm-label">
                To
              </label>
              <select id="tx-to" name="to_account" className="crm-input" required>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.currency})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tx-to-amount" className="crm-label">
                Amount received (if the currency changes)
              </label>
              <input
                id="tx-to-amount"
                name="to_amount"
                className="crm-input"
                inputMode="decimal"
                autoComplete="off"
              />
            </div>
          </>
        )}

        {type === "pago_deuda" && (
          <div>
            <label htmlFor="tx-debt" className="crm-label">
              Debt you&apos;re paying
            </label>
            <select id="tx-debt" name="debt" className="crm-input" required>
              {debts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="tx-description" className="crm-label">
            Description
          </label>
          <input id="tx-description" name="description" className="crm-input" autoComplete="off" />
        </div>
        <Submit />
      </div>
    </form>
  );
}
