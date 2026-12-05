import type { Metadata } from "next";
import Link from "next/link";
import { createInvoiceAction } from "@/app/crm/actions";
import { ErrorNotice, PageTitle, SectionTitle, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { requireSession } from "@/lib/crm/auth";
import { listInvoices } from "@/lib/crm/data";
import { formatDate, money, todayBogota } from "@/lib/crm/format";

export const metadata: Metadata = { title: "Invoices" };

const STATUS = {
  borrador: { label: "Draft", className: "text-muted" },
  enviada: { label: "Sent", className: "text-fg" },
  pagada: { label: "Paid", className: "text-accent" },
};

export default async function CobrosPage({ searchParams }: { searchParams: PageSearchParams }) {
  await requireSession();
  const [invoices, params] = await Promise.all([listInvoices(), searchParams]);

  return (
    <>
      <PageTitle title="Invoices" />
      <ErrorNotice message={firstParam(params.e)} />

      <section className="mb-12">
        <SectionTitle>New invoice</SectionTitle>
        <form action={createInvoiceAction} className="crm-card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="inv-client" className="crm-label">
              Client
            </label>
            <input id="inv-client" name="client_name" className="crm-input" autoComplete="off" required />
          </div>
          <div>
            <label htmlFor="inv-doc" className="crm-label">
              Tax ID (NIT) / ID number
            </label>
            <input id="inv-doc" name="client_doc" className="crm-input" autoComplete="off" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="inv-email" className="crm-label">
              Client email
            </label>
            <input id="inv-email" name="client_email" type="email" className="crm-input" autoComplete="off" />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor="inv-concept" className="crm-label">
              Description
            </label>
            <textarea id="inv-concept" name="concept" rows={2} className="crm-input" required />
          </div>
          <div>
            <label htmlFor="inv-amount" className="crm-label">
              Amount
            </label>
            <input id="inv-amount" name="amount" className="crm-input" inputMode="decimal" autoComplete="off" required />
          </div>
          <div>
            <label htmlFor="inv-currency" className="crm-label">
              Currency
            </label>
            <select id="inv-currency" name="currency" className="crm-input">
              <option>COP</option>
              <option>USD</option>
            </select>
          </div>
          <div>
            <label htmlFor="inv-issued" className="crm-label">
              Date
            </label>
            <input id="inv-issued" name="issued_on" type="date" className="crm-input" defaultValue={todayBogota()} required />
          </div>
          <div>
            <label htmlFor="inv-due" className="crm-label">
              Payment due date
            </label>
            <input id="inv-due" name="due_on" type="date" className="crm-input" />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <button type="submit" className="crm-btn">
              Create draft
            </button>
          </div>
        </form>
      </section>

      <section>
        <SectionTitle>Invoices</SectionTitle>
        <div className="crm-card overflow-x-auto">
          {invoices.length === 0 ? (
            <p className="text-muted text-sm">You haven&apos;t created any invoices yet.</p>
          ) : (
            <table className="crm-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th className="num">Amount</th>
                  <th>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td className="text-muted">{String(invoice.number).padStart(3, "0")}</td>
                    <td>
                      {invoice.client_name}
                      <span className="text-muted block max-w-xs truncate text-xs">{invoice.concept}</span>
                    </td>
                    <td className="text-muted whitespace-nowrap">{formatDate(invoice.issued_on)}</td>
                    <td className={STATUS[invoice.status].className}>{STATUS[invoice.status].label}</td>
                    <td className="num font-medium">{money(invoice.amount, invoice.currency)}</td>
                    <td className="num">
                      <Link href={`/crm/finanzas/cobros/${invoice.id}`} className="crm-btn crm-btn-quiet">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
