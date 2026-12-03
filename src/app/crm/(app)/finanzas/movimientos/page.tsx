import type { Metadata } from "next";
import Link from "next/link";
import TxForm from "@/components/crm/TxForm";
import { ErrorNotice, PageTitle, TxTable, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { requireSession } from "@/lib/crm/auth";
import { getSettings, listAccounts, listDebts, listTransactions, monthSummary } from "@/lib/crm/data";
import { currentMonth, formatMonth, money, percent, todayBogota } from "@/lib/crm/format";

export const metadata: Metadata = { title: "Movimientos" };

function shiftMonth(month: string, delta: number): string {
  const [year, monthIndex] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthIndex - 1 + delta, 1)).toISOString().slice(0, 7);
}

export default async function MovimientosPage({ searchParams }: { searchParams: PageSearchParams }) {
  await requireSession();
  const params = await searchParams;
  const requested = firstParam(params.mes) ?? "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : currentMonth();
  const back = `/crm/finanzas/movimientos?mes=${month}`;

  const [accounts, debts, settings, transactions] = await Promise.all([
    listAccounts(),
    listDebts(),
    getSettings(),
    listTransactions({ month }),
  ]);
  const summary = await monthSummary(month, settings.trm);

  return (
    <>
      <PageTitle title="Movimientos">
        <div className="flex items-center gap-2 text-sm">
          <Link
            href={`/crm/finanzas/movimientos?mes=${shiftMonth(month, -1)}`}
            className="crm-btn crm-btn-quiet"
            aria-label="Mes anterior"
          >
            ←
          </Link>
          <span className="min-w-36 text-center capitalize">{formatMonth(month)}</span>
          <Link
            href={`/crm/finanzas/movimientos?mes=${shiftMonth(month, 1)}`}
            className="crm-btn crm-btn-quiet"
            aria-label="Mes siguiente"
          >
            →
          </Link>
        </div>
      </PageTitle>

      <ErrorNotice message={firstParam(params.e)} />

      <div className="crm-card mb-8">
        <TxForm accounts={accounts} debts={debts} today={todayBogota()} back={back} />
      </div>

      <dl className="mb-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div className="flex gap-2">
          <dt className="text-muted">Ingresos</dt>
          <dd className="text-accent">{money(summary.income)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted">Gastos</dt>
          <dd>{money(summary.expenses)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted">Quedó</dt>
          <dd className={summary.savings < 0 ? "text-red-300" : ""}>{money(summary.savings)}</dd>
        </div>
        {summary.savingsRate !== null && (
          <div className="flex gap-2">
            <dt className="text-muted">Tasa de ahorro</dt>
            <dd>{percent(summary.savingsRate)}</dd>
          </div>
        )}
      </dl>

      <div className="crm-card">
        <TxTable transactions={transactions} back={back} />
      </div>
    </>
  );
}
