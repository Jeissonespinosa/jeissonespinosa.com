import type { Metadata } from "next";
import Link from "next/link";
import TxForm from "@/components/crm/TxForm";
import { ErrorNotice, SectionTitle, TxTable, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { requireSession } from "@/lib/crm/auth";
import {
  type Debt,
  type MonthSummary,
  type NetWorth,
  getSettings, listAccounts, listDebts, listTransactions, monthSummary, netWorth,
} from "@/lib/crm/data";
import { categoryLabel, currentMonth, formatMonth, money, percent, todayBogota, usdAmount } from "@/lib/crm/format";

export const metadata: Metadata = { title: "Overview" };

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="crm-card">
      <p className="crm-label">{label}</p>
      <p className="font-display text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="text-muted mt-1 text-xs">{hint}</p>}
    </div>
  );
}

type Tip = { title: string; detail: string };

/** Sugerencias calculadas con los datos registrados, de la más urgente a la menos. */
function suggestions(worth: NetWorth, summary: MonthSummary, debts: Debt[], trm: number): Tip[] {
  const tips: Tip[] = [];
  const remainingCop = Math.max(worth.goalUsd - worth.netUsd, 0) * trm;

  if (summary.income === 0 && summary.expenses === 0) {
    tips.push({
      title: "Record this month's income and expenses",
      detail: "Without transactions there is no savings rate to work with. Log them here or send them to the WhatsApp assistant as they happen.",
    });
  } else if (summary.income === 0) {
    tips.push({
      title: "No income recorded this month",
      detail: `You have ${money(summary.expenses)} in expenses and no income. Record what came in, or this month is running on savings.`,
    });
  }

  const costly = debts.filter((d) => d.balance > 0 && d.rate_ea > 0).sort((a, b) => b.rate_ea - a.rate_ea)[0];
  if (costly) {
    tips.push({
      title: `Pay down ${costly.name} first`,
      detail: `It has the highest rate (${percent(costly.rate_ea / 100)} EAR). Your debts cost about ${money(worth.monthlyInterestCop)} a month in interest, which is money that never reaches the goal.`,
    });
  }

  if (summary.income > 0) {
    if (summary.savings <= 0) {
      tips.push({
        title: "You spent more than you earned this month",
        detail: `Expenses are ${money(-summary.savings)} above income. Until this turns positive, net worth goes down.`,
      });
    } else {
      const years = remainingCop / summary.savings / 12;
      tips.push({
        title: `Saving ${money(summary.savings)} this month (${percent(summary.savingsRate ?? 0)} of income)`,
        detail:
          years > 50
            ? "At this pace the goal is more than 50 years away. Cutting expenses will not close that gap: the lever is more income."
            : `At this pace you reach ${money(worth.goalUsd, "USD")} in about ${years.toFixed(1)} years. Every extra peso saved or earned shortens it.`,
      });
    }
  }

  tips.push({
    title: `To reach the goal in 3 years: ${money(remainingCop / 36)} a month`,
    detail: `That is ${money(remainingCop / 60)} a month for 5 years, before any investment return. Use it as the target for what you need to keep after expenses.`,
  });

  const top = summary.byCategory[0];
  if (top && summary.expenses > 0 && top.total / summary.expenses >= 0.3) {
    tips.push({
      title: `${categoryLabel(top.category)} is ${percent(top.total / summary.expenses, 0)} of your spending`,
      detail: `${money(top.total)} this month. It is the first place to look for a cut.`,
    });
  }

  if (summary.expenses > 0 && worth.liquidCop > 0) {
    const months = worth.liquidCop / summary.expenses;
    if (months < 3) {
      tips.push({
        title: `Your cash covers ${months.toFixed(1)} months of expenses`,
        detail: "Build it up to at least 3 months before investing or taking on new commitments.",
      });
    }
  }

  return tips.slice(0, 4);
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
  const tips = suggestions(worth, summary, debts, settings.trm);

  return (
    <div className="space-y-10">
      <ErrorNotice message={firstParam(params.e)} />

      {/* Patrimonio y meta */}
      <section className="crm-card mt-6 p-6 sm:p-8">
        <p className="crm-label">Net worth</p>
        <p className="font-display text-5xl font-semibold tracking-tight sm:text-7xl">
          {usdAmount(worth.netUsd)}
          <span className="text-muted ml-3 text-lg font-normal tracking-normal sm:text-2xl">USD</span>
        </p>
        <p className="text-muted mt-2">
          {money(worth.netCop)} · TRM {money(settings.trm)}
        </p>

        <div className="mt-8">
          <div className="mb-2 flex items-baseline justify-between gap-4 text-sm">
            <span>
              Goal {money(worth.goalUsd, "USD")} · <span className="text-accent">{percent(worth.progress, 2)}</span>
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Progress toward the net worth goal"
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
        <Stat
          label="Liquid assets"
          value={money(worth.liquidCop)}
          hint={`${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}`}
        />
        <Stat
          label="Debt"
          value={money(worth.debtCop)}
          hint={worth.monthlyInterestCop > 0 ? `≈ ${money(worth.monthlyInterestCop)} in interest per month` : "No interest"}
        />
        <Stat label={`Income · ${formatMonth(month)}`} value={money(summary.income)} />
        <Stat
          label={`Expenses · ${formatMonth(month)}`}
          value={money(summary.expenses)}
          hint={
            summary.savingsRate === null
              ? "No income recorded this month"
              : `Savings rate ${percent(summary.savingsRate)}`
          }
        />
      </section>

      {tips.length > 0 && (
        <section>
          <SectionTitle>Next steps toward the goal</SectionTitle>
          <ul className="crm-card divide-line divide-y">
            {tips.map((tip) => (
              <li key={tip.title} className="py-3 first:pt-0 last:pb-0">
                <p className="font-medium">{tip.title}</p>
                <p className="text-muted mt-0.5 text-sm">{tip.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <SectionTitle>Add transaction</SectionTitle>
        <div className="crm-card">
          <TxForm accounts={accounts} debts={debts} today={todayBogota()} back="/crm/finanzas" />
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionTitle>Accounts</SectionTitle>
          <div className="crm-card">
            {accounts.length === 0 ? (
              <p className="text-muted text-sm">
                Create your accounts in{" "}
                <Link href="/crm/finanzas/cuentas" className="text-fg underline underline-offset-4">
                  Accounts and debts
                </Link>{" "}
                with their balance as of today.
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
          <SectionTitle>Debts</SectionTitle>
          <div className="crm-card">
            {debts.length === 0 ? (
              <p className="text-muted text-sm">No debts recorded.</p>
            ) : (
              <ul className="divide-line divide-y">
                {debts.map((debt) => (
                  <li key={debt.id} className="flex items-baseline justify-between gap-4 py-2.5">
                    <span>
                      {debt.name}
                      <span className="text-muted ml-2 text-xs">
                        {debt.rate_ea > 0 ? `${percent(debt.rate_ea / 100)} EAR` : "0%"}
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
        <SectionTitle>Where it went · {formatMonth(month)}</SectionTitle>
        <div className="crm-card">
          {summary.byCategory.length === 0 ? (
            <p className="text-muted text-sm">No expenses this month yet.</p>
          ) : (
            <ul className="space-y-3">
              {summary.byCategory.map(({ category, total }) => (
                <li key={category}>
                  <div className="mb-1 flex items-baseline justify-between gap-4 text-sm">
                    <span>{categoryLabel(category)}</span>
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
          <h2 className="section-label">Latest transactions</h2>
          <Link href="/crm/finanzas/movimientos" className="text-muted hover:text-fg text-sm underline underline-offset-4">
            View all
          </Link>
        </div>
        <div className="crm-card">
          <TxTable transactions={recent} back="/crm/finanzas" />
        </div>
      </section>
    </div>
  );
}
