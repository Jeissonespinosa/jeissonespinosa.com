import type { Metadata } from "next";
import {
  archiveAccountAction,
  archiveDebtAction,
  createAccountAction,
  createDebtAction,
} from "@/app/crm/actions";
import { ErrorNotice, PageTitle, SectionTitle, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { requireSession } from "@/lib/crm/auth";
import { listAccounts, listDebts } from "@/lib/crm/data";
import { money, percent } from "@/lib/crm/format";

export const metadata: Metadata = { title: "Accounts and debts" };

const KIND_LABEL = { efectivo: "Cash", banco: "Bank", billetera: "Digital wallet", inversion: "Investment" };

export default async function CuentasPage({ searchParams }: { searchParams: PageSearchParams }) {
  await requireSession();
  const [accounts, debts, params] = await Promise.all([listAccounts(), listDebts(), searchParams]);

  return (
    <>
      <PageTitle title="Accounts and debts" />
      <ErrorNotice message={firstParam(params.e)} />

      <section className="mb-12">
        <SectionTitle>Accounts</SectionTitle>
        <div className="crm-card mb-4 overflow-x-auto">
          {accounts.length === 0 ? (
            <p className="text-muted text-sm">
              Create an account for each place you keep money (Nequi, cash, bank) with today&apos;s balance. From then
              on, the balance is calculated automatically from your transactions.
            </p>
          ) : (
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Type</th>
                  <th className="num">Opening balance</th>
                  <th className="num">Current balance</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((account) => (
                  <tr key={account.id}>
                    <td>{account.name}</td>
                    <td className="text-muted">{KIND_LABEL[account.kind]}</td>
                    <td className="num text-muted">{money(account.opening_balance, account.currency)}</td>
                    <td className={`num font-medium ${account.balance < 0 ? "text-red-300" : ""}`}>
                      {money(account.balance, account.currency)}
                    </td>
                    <td className="num">
                      <form action={archiveAccountAction}>
                        <input type="hidden" name="id" value={account.id} />
                        <button type="submit" className="crm-btn crm-btn-quiet" aria-label={`Archive ${account.name}`}>
                          Archive
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <form action={createAccountAction} className="crm-card grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <div>
            <label htmlFor="account-name" className="crm-label">
              New account
            </label>
            <input id="account-name" name="name" className="crm-input" placeholder="Nequi" autoComplete="off" required />
          </div>
          <div>
            <label htmlFor="account-kind" className="crm-label">
              Type
            </label>
            <select id="account-kind" name="kind" className="crm-input" defaultValue="billetera">
              {Object.entries(KIND_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="account-currency" className="crm-label">
              Currency
            </label>
            <select id="account-currency" name="currency" className="crm-input">
              <option>COP</option>
              <option>USD</option>
            </select>
          </div>
          <div>
            <label htmlFor="account-opening" className="crm-label">
              Balance today
            </label>
            <input
              id="account-opening"
              name="opening_balance"
              className="crm-input"
              inputMode="decimal"
              placeholder="2.000.000"
              autoComplete="off"
            />
          </div>
          <button type="submit" className="crm-btn">
            Create account
          </button>
        </form>
      </section>

      <section>
        <SectionTitle>Debts</SectionTitle>
        <div className="crm-card mb-4 overflow-x-auto">
          {debts.length === 0 ? (
            <p className="text-muted text-sm">
              Record each debt with what you owe today. Card purchases increase it and payments reduce it.
            </p>
          ) : (
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Debt</th>
                  <th className="num">Rate (EAR)</th>
                  <th className="num">Minimum payment</th>
                  <th className="num">Payment day</th>
                  <th className="num">Current balance</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {debts.map((debt) => (
                  <tr key={debt.id}>
                    <td>
                      {debt.name}
                      {debt.notes && <span className="text-muted block text-xs">{debt.notes}</span>}
                    </td>
                    <td className="num">{percent(debt.rate_ea / 100)}</td>
                    <td className="num text-muted">{debt.min_payment ? money(debt.min_payment) : "—"}</td>
                    <td className="num text-muted">{debt.due_day ?? "—"}</td>
                    <td className="num font-medium">{money(debt.balance)}</td>
                    <td className="num">
                      <form action={archiveDebtAction}>
                        <input type="hidden" name="id" value={debt.id} />
                        <button type="submit" className="crm-btn crm-btn-quiet" aria-label={`Archive ${debt.name}`}>
                          Archive
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <form action={createDebtAction} className="crm-card grid gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          <div>
            <label htmlFor="debt-name" className="crm-label">
              New debt
            </label>
            <input id="debt-name" name="name" className="crm-input" placeholder="Nu credit card" autoComplete="off" required />
          </div>
          <div>
            <label htmlFor="debt-opening" className="crm-label">
              Owed today (COP)
            </label>
            <input
              id="debt-opening"
              name="opening_balance"
              className="crm-input"
              inputMode="decimal"
              autoComplete="off"
              required
            />
          </div>
          <div>
            <label htmlFor="debt-rate" className="crm-label">
              Rate (EAR) %
            </label>
            <input id="debt-rate" name="rate_ea" className="crm-input" inputMode="decimal" placeholder="27" autoComplete="off" />
          </div>
          <div>
            <label htmlFor="debt-min" className="crm-label">
              Minimum payment
            </label>
            <input id="debt-min" name="min_payment" className="crm-input" inputMode="decimal" autoComplete="off" />
          </div>
          <div>
            <label htmlFor="debt-day" className="crm-label">
              Payment day
            </label>
            <input id="debt-day" name="due_day" type="number" min={1} max={31} className="crm-input" />
          </div>
          <button type="submit" className="crm-btn">
            Create debt
          </button>
          <div className="sm:col-span-2 lg:col-span-6">
            <label htmlFor="debt-notes" className="crm-label">
              Notes
            </label>
            <input id="debt-notes" name="notes" className="crm-input" autoComplete="off" />
          </div>
        </form>
      </section>
    </>
  );
}
