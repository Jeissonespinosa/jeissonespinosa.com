import type { Metadata } from "next";
import Link from "next/link";
import TxForm from "@/components/crm/TxForm";
import { ErrorNotice, SectionTitle, TxTable, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { requireSession } from "@/lib/crm/auth";
import { getSettings, listAccounts, listDebts, listTransactions, monthSummary, netWorth } from "@/lib/crm/data";
import { currentMonth, formatMonth, money, percent, todayBogota } from "@/lib/crm/format";

export const metadata: Metadata = { title: "Resumen" };

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="crm-card">
      <p className="crm-label">{label}</p>
      <p className="font-display text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="text-muted mt-1 text-xs">{hint}</p>}
    </div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: PageSearchParams }) {
  await requireSession();
  const month = currentMonth();
  const [accounts, debts, settings, recent, params] = await Promise.all([
    listAccounts(),
    listDebts(),
    getSettings(),
    listTransactions({ limit: 8 }),
    searchParams,
  ]);
  const worth = netWorth(accounts, debts, settings);
  const summary = await monthSummary(month, settings.trm);
  const topCategory = summary.byCategory[0]?.total ?? 0;
  const remainingUsd = Math.max(worth.goalUsd - worth.netUsd, 0);

  return (
    <div className="space-y-10">
      <ErrorNotice message={firstParam(params.e)} />

      {/* Patrimonio y meta */}
      <section className="crm-card mt-6 p-6 sm:p-8">
        <p className="crm-label">Patrimonio neto</p>
        <p className="font-display text-5xl font-semibold tracking-tight sm:text-7xl">
          {money(worth.netUsd, "USD")}
        </p>
        <p className="text-muted mt-2">
          {money(worth.netCop)} · TRM {money(settings.trm)}
        </p>

        <div className="mt-8">
          <div className="mb-2 flex items-baseline justify-between gap-4 text-sm">
            <span>
              Meta {money(worth.goalUsd, "USD")} · <span className="text-accent">{percent(worth.progress, 2)}</span>
            </span>
            <span className="text-muted">Faltan {money(remainingUsd, "USD")}</span>
          </div>
          <div
            role="progressbar"
            aria-label="Avance hacia la meta de patrimonio"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(worth.progress * 100)}
            className="bg-line h-2 overflow-hidden rounded-full"
          >
            <div className="bg-accent h-full rounded-full" style={{ width: `${Math.max(worth.progress * 100, 0.5)}%` }} />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Liquidez" value={money(worth.liquidCop)} hint={`${accounts.length} cuentas`} />
        <Stat
          label="Deuda"
          value={money(worth.debtCop)}
          hint={worth.monthlyInterestCop > 0 ? `≈ ${money(worth.monthlyInterestCop)} de interés al mes` : "Sin interés"}
        />
        <Stat label={`Ingresos · ${formatMonth(month)}`} value={money(summary.income)} />
        <Stat
          label={`Gastos · ${formatMonth(month)}`}
          value={money(summary.expenses)}
          hint={
            summary.savingsRate === null
              ? "Sin ingresos registrados este mes"
              : `Tasa de ahorro ${percent(summary.savingsRate)}`
          }
        />
      </section>

      <section>
        <SectionTitle>Registrar movimiento</SectionTitle>
        <div className="crm-card">
          <TxForm accounts={accounts} debts={debts} today={todayBogota()} back="/crm/finanzas" />
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionTitle>Cuentas</SectionTitle>
          <div className="crm-card">
            {accounts.length === 0 ? (
              <p className="text-muted text-sm">
                Crea tus cuentas en{" "}
                <Link href="/crm/finanzas/cuentas" className="text-fg underline underline-offset-4">
                  Cuentas y deudas
                </Link>{" "}
                con el saldo que tienen hoy.
              </p>
            ) : (
              <ul className="divide-line divide-y">
                {accounts.map((account) => (
                  <li key={account.id} className="flex items-baseline justify-between gap-4 py-2.5">
                    <span>{account.name}</span>
                    <span className={account.balance < 0 ? "text-red-300" : ""}>
                      {money(account.balance, account.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section>
          <SectionTitle>Deudas</SectionTitle>
          <div className="crm-card">
            {debts.length === 0 ? (
              <p className="text-muted text-sm">Sin deudas registradas.</p>
            ) : (
              <ul className="divide-line divide-y">
                {debts.map((debt) => (
                  <li key={debt.id} className="flex items-baseline justify-between gap-4 py-2.5">
                    <span>
                      {debt.name}
                      <span className="text-muted ml-2 text-xs">
                        {debt.rate_ea > 0 ? `${percent(debt.rate_ea / 100)} E.A.` : "0%"}
                      </span>
                    </span>
                    <span>{money(debt.balance)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section>
        <SectionTitle>En qué se fue · {formatMonth(month)}</SectionTitle>
        <div className="crm-card">
          {summary.byCategory.length === 0 ? (
            <p className="text-muted text-sm">Aún no hay gastos este mes.</p>
          ) : (
            <ul className="space-y-3">
              {summary.byCategory.map(({ category, total }) => (
                <li key={category}>
                  <div className="mb-1 flex items-baseline justify-between gap-4 text-sm">
                    <span>{category}</span>
                    <span>
                      {money(total)} <span className="text-muted text-xs">{percent(total / summary.expenses, 0)}</span>
                    </span>
                  </div>
                  <div className="bg-line h-1.5 overflow-hidden rounded-full" aria-hidden>
                    <div className="bg-fg h-full rounded-full" style={{ width: `${(total / topCategory) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="section-label">Últimos movimientos</h2>
          <Link href="/crm/finanzas/movimientos" className="text-muted hover:text-fg text-sm underline underline-offset-4">
            Ver todos
          </Link>
        </div>
        <div className="crm-card">
          <TxTable transactions={recent} back="/crm/finanzas" />
        </div>
      </section>
    </div>
  );
}
