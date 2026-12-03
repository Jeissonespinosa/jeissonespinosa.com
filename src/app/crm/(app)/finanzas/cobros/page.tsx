import type { Metadata } from "next";
import Link from "next/link";
import { createInvoiceAction } from "@/app/crm/actions";
import { ErrorNotice, PageTitle, SectionTitle, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { requireSession } from "@/lib/crm/auth";
import { listInvoices } from "@/lib/crm/data";
import { formatDate, money, todayBogota } from "@/lib/crm/format";

export const metadata: Metadata = { title: "Cobros" };

const STATUS = {
  borrador: { label: "Borrador", className: "text-muted" },
  enviada: { label: "Enviada", className: "text-fg" },
  pagada: { label: "Pagada", className: "text-accent" },
};

export default async function CobrosPage({ searchParams }: { searchParams: PageSearchParams }) {
  await requireSession();
  const [invoices, params] = await Promise.all([listInvoices(), searchParams]);

  return (
    <>
      <PageTitle title="Cobros" />
      <ErrorNotice message={firstParam(params.e)} />

      <section className="mb-12">
        <SectionTitle>Nueva cuenta de cobro</SectionTitle>
        <form action={createInvoiceAction} className="crm-card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="inv-client" className="crm-label">
              Cliente
            </label>
            <input id="inv-client" name="client_name" className="crm-input" autoComplete="off" required />
          </div>
          <div>
            <label htmlFor="inv-doc" className="crm-label">
              NIT / identificación
            </label>
            <input id="inv-doc" name="client_doc" className="crm-input" autoComplete="off" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="inv-email" className="crm-label">
              Correo del cliente
            </label>
            <input id="inv-email" name="client_email" type="email" className="crm-input" autoComplete="off" />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor="inv-concept" className="crm-label">
              Concepto
            </label>
            <textarea id="inv-concept" name="concept" rows={2} className="crm-input" required />
          </div>
          <div>
            <label htmlFor="inv-amount" className="crm-label">
              Valor
            </label>
            <input id="inv-amount" name="amount" className="crm-input" inputMode="decimal" autoComplete="off" required />
          </div>
          <div>
            <label htmlFor="inv-currency" className="crm-label">
              Moneda
            </label>
            <select id="inv-currency" name="currency" className="crm-input">
              <option>COP</option>
              <option>USD</option>
            </select>
          </div>
          <div>
            <label htmlFor="inv-issued" className="crm-label">
              Fecha
            </label>
            <input id="inv-issued" name="issued_on" type="date" className="crm-input" defaultValue={todayBogota()} required />
          </div>
          <div>
            <label htmlFor="inv-due" className="crm-label">
              Fecha límite de pago
            </label>
            <input id="inv-due" name="due_on" type="date" className="crm-input" />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <button type="submit" className="crm-btn">
              Crear borrador
            </button>
          </div>
        </form>
      </section>

      <section>
        <SectionTitle>Cuentas de cobro</SectionTitle>
        <div className="crm-card overflow-x-auto">
          {invoices.length === 0 ? (
            <p className="text-muted text-sm">Aún no has creado cuentas de cobro.</p>
          ) : (
            <table className="crm-table">
              <thead>
                <tr>
                  <th>N.º</th>
                  <th>Cliente</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th className="num">Valor</th>
                  <th>
                    <span className="sr-only">Abrir</span>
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
                        Abrir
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
