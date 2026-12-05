import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteInvoiceAction, payInvoiceAction, sendInvoiceAction } from "@/app/crm/actions";
import PrintButton from "@/components/crm/PrintButton";
import { ErrorNotice, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { requireSession } from "@/lib/crm/auth";
import { renderCobroHtml } from "@/lib/crm/cobro";
import { getInvoice, getSettings, listAccounts } from "@/lib/crm/data";
import { todayBogota } from "@/lib/crm/format";

export const metadata: Metadata = { title: "Invoice" };

export default async function CobroPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: PageSearchParams;
}) {
  await requireSession();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const invoice = /^\d+$/.test(id) ? await getInvoice(Number(id)) : null;
  if (!invoice) notFound();

  const [settings, accounts] = await Promise.all([getSettings(), listAccounts()]);
  const back = `/crm/finanzas/cobros/${invoice.id}`;
  const payable = accounts.filter((account) => account.currency === invoice.currency);

  return (
    <>
      <div className="mt-6 mb-6 flex flex-wrap items-center gap-3 print:hidden">
        <Link href="/crm/finanzas/cobros" className="crm-btn crm-btn-quiet">
          ← Invoices
        </Link>
        <PrintButton />
        {invoice.status !== "pagada" && (
          <form action={sendInvoiceAction}>
            <input type="hidden" name="id" value={invoice.id} />
            <input type="hidden" name="back" value={back} />
            <button type="submit" className="crm-btn" disabled={!invoice.client_email}>
              {invoice.status === "enviada" ? "Resend by email" : "Send by email"}
            </button>
          </form>
        )}
        {invoice.status === "borrador" && (
          <form action={deleteInvoiceAction}>
            <input type="hidden" name="id" value={invoice.id} />
            <button type="submit" className="crm-btn crm-btn-quiet">
              Delete draft
            </button>
          </form>
        )}
      </div>

      <div className="print:hidden">
        <ErrorNotice message={firstParam(query.e)} />
        <p className="text-muted mb-6 text-sm">
          {invoice.status === "pagada" && "Paid: the income is already in your transactions."}
          {invoice.status === "enviada" && `Sent to ${invoice.client_email}.`}
          {invoice.status === "borrador" &&
            (invoice.client_email
              ? `Draft. Sending it will email it to ${invoice.client_email}.`
              : "Draft with no client email: you can print it or save it as a PDF.")}
          {!settings.issuer_name && " Your issuer details are missing: fill them in under Settings."}
        </p>
      </div>

      {/* HTML generado en el servidor con todos los valores escapados (ver renderCobroHtml). */}
      <div
        className="overflow-hidden rounded-2xl bg-white print:rounded-none"
        dangerouslySetInnerHTML={{ __html: renderCobroHtml(invoice, settings) }}
      />

      {invoice.status !== "pagada" && (
        <form
          action={payInvoiceAction}
          className="crm-card mt-8 grid gap-4 sm:grid-cols-3 sm:items-end print:hidden"
        >
          <input type="hidden" name="id" value={invoice.id} />
          <input type="hidden" name="back" value={back} />
          <div>
            <label htmlFor="pay-account" className="crm-label">
              Payment went into
            </label>
            <select id="pay-account" name="account" className="crm-input" required>
              {payable.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pay-date" className="crm-label">
              Payment date
            </label>
            <input id="pay-date" name="date" type="date" className="crm-input" defaultValue={todayBogota()} required />
          </div>
          <button type="submit" className="crm-btn" disabled={payable.length === 0}>
            Mark as paid and record income
          </button>
          {payable.length === 0 && (
            <p className="text-muted text-sm sm:col-span-3">
              You don&apos;t have an account in {invoice.currency}. Create one in Accounts and debts to record this payment.
            </p>
          )}
        </form>
      )}
    </>
  );
}
