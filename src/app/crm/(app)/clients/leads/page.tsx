import type { Metadata } from "next";
import Link from "next/link";
import { analyzeLeadsAction, setLeadStatusAction } from "@/app/crm/scan-actions";
import { tailorResumeAction } from "@/app/crm/work-actions";
import CopyButton from "@/components/crm/CopyButton";
import ScanPanel from "@/components/crm/ScanPanel";
import { ErrorNotice, PageTitle, firstParam, type PageSearchParams } from "@/components/crm/ui";
import {
  COUNTRIES,
  COUNTRY_LABEL,
  LEAD_STATUSES,
  LEAD_STATUS_LABEL,
  MIN_LEAD_FIT,
  VARIANT_LABEL,
  countryOf,
  leadCounts,
  listLeads,
  variantStats,
  type Country,
  type LeadStatus,
} from "@/lib/crm/clients";

export const metadata: Metadata = { title: "LinkedIn leads" };

// Las acciones de esta página esperan a Apify y llaman a Claude.
export const maxDuration = 300;

const NEXT_STATUS: Record<LeadStatus, { status: LeadStatus; label: string }[]> = {
  new: [
    { status: "contacted", label: "Contacted" },
    { status: "discarded", label: "Discard" },
  ],
  contacted: [
    { status: "replied", label: "Replied" },
    { status: "discarded", label: "Discard" },
  ],
  replied: [
    { status: "won", label: "Won" },
    { status: "discarded", label: "Discard" },
  ],
  won: [{ status: "replied", label: "Undo" }],
  discarded: [{ status: "new", label: "Restore" }],
};

export default async function Page({ searchParams }: { searchParams: PageSearchParams }) {
  const params = await searchParams;
  const statusParam = firstParam(params.status);
  const status: LeadStatus = LEAD_STATUSES.includes(statusParam as LeadStatus) ? (statusParam as LeadStatus) : "new";
  const countryParam = firstParam(params.country) as Country;
  const country = COUNTRIES.includes(countryParam) ? countryParam : null;
  const contactOnly = firstParam(params.contact) === "1";
  const [all, counts, stats] = await Promise.all([listLeads(status), leadCounts(), variantStats()]);
  const inCountry = all.filter((lead) => !country || countryOf(lead.location) === country);
  const leads = inCountry.filter((lead) => !contactOnly || lead.contact_name);

  /** Enlace a esta lista cambiando alguno de los filtros. */
  const link = (next: { status?: LeadStatus; country?: Country | null; contact?: boolean }) => {
    const query = new URLSearchParams({ status: next.status ?? status });
    const nextCountry = next.country === undefined ? country : next.country;
    if (nextCountry) query.set("country", nextCountry);
    if (next.contact ?? contactOnly) query.set("contact", "1");
    return `/crm/clients/leads?${query}`;
  };
  const here = link({});
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs whitespace-nowrap transition-colors ${
      active ? "border-fg bg-fg text-bg" : "border-line text-muted hover:text-fg"
    }`;
  const countriesHere = COUNTRIES.filter((value) => all.some((lead) => countryOf(lead.location) === value));

  return (
    <>
      <PageTitle title="LinkedIn leads">
        {counts.pending > 0 && (
          <form action={analyzeLeadsAction}>
            <button type="submit" className="crm-btn">
              Qualify {counts.pending} pending
            </button>
          </form>
        )}
      </PageTitle>
      <ErrorNotice message={firstParam(params.e)} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        {stats.map((row) => (
          <div key={row.variant} className="crm-card">
            <p className="crm-label">Message {VARIANT_LABEL[row.variant]}</p>
            <p className="mt-1 text-2xl font-medium">
              {row.sent > 0 ? `${Math.round((row.replies / row.sent) * 100)}%` : "–"}
              <span className="text-muted ml-2 text-sm font-normal">
                {row.replies} replies of {row.sent} sent
              </span>
            </p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {LEAD_STATUSES.map((value) => (
          <Link key={value} href={link({ status: value })} className={chip(value === status)}>
            {LEAD_STATUS_LABEL[value]} · {counts[value]}
          </Link>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="crm-label mr-1">Country</span>
        <Link href={link({ country: null })} className={chip(country === null)}>
          All · {all.length}
        </Link>
        {countriesHere.map((value) => (
          <Link key={value} href={link({ country: value })} className={chip(value === country)}>
            {COUNTRY_LABEL[value]} · {all.filter((lead) => countryOf(lead.location) === value).length}
          </Link>
        ))}
        <span className="crm-label mr-1 ml-4">Contact</span>
        <Link href={link({ contact: !contactOnly })} className={chip(contactOnly)} aria-pressed={contactOnly}>
          With a named contact · {inCountry.filter((lead) => lead.contact_name).length}
        </Link>
      </div>

      <section className="mb-12">
        <div className="crm-card overflow-x-auto">
          {leads.length === 0 ? (
            <p className="text-muted text-sm">No leads match these filters.</p>
          ) : (
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Why now and message</th>
                  <th>Contact</th>
                  <th className="num">Fit</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td className="min-w-48 align-top">
                      {lead.linkedin_url ? (
                        <a href={lead.linkedin_url} target="_blank" rel="noreferrer" className="font-medium underline">
                          {lead.company}
                        </a>
                      ) : (
                        <span className="font-medium">{lead.company}</span>
                      )}
                      <span className="text-muted block text-xs">
                        {[lead.location, lead.industry, lead.employees ? `${lead.employees} employees` : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      {lead.website && (
                        <a
                          href={lead.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-muted block text-xs underline"
                        >
                          {lead.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                        </a>
                      )}
                    </td>
                    <td className="min-w-72 align-top">
                      {lead.signal_url ? (
                        <a href={lead.signal_url} target="_blank" rel="noreferrer" className="underline">
                          Hiring: {lead.signal}
                        </a>
                      ) : (
                        <span>Hiring: {lead.signal}</span>
                      )}
                      {(lead.message ?? lead.angle) && (
                        <span className="border-line mt-2 block max-w-xl rounded-lg border p-2 text-xs">
                          {lead.variant && (
                            <span className="text-muted mb-1 block uppercase tracking-wide">
                              Message {VARIANT_LABEL[lead.variant]}
                            </span>
                          )}
                          {lead.message ?? lead.angle}
                          <span className="mt-2 block">
                            <CopyButton text={lead.message ?? lead.angle ?? ""} />
                          </span>
                        </span>
                      )}
                      {lead.reason && <span className="text-muted mt-1 block max-w-xl text-xs">{lead.reason}</span>}
                    </td>
                    <td className="align-top whitespace-nowrap">
                      {lead.contact_name ? (
                        <>
                          {lead.contact_url ? (
                            <a href={lead.contact_url} target="_blank" rel="noreferrer" className="underline">
                              {lead.contact_name}
                            </a>
                          ) : (
                            lead.contact_name
                          )}
                          <span className="text-muted block max-w-56 truncate text-xs">{lead.contact_title}</span>
                        </>
                      ) : (
                        <span className="text-muted">–</span>
                      )}
                    </td>
                    <td
                      className={`num align-top font-medium ${
                        lead.fit === null ? "text-muted" : lead.fit >= 70 ? "text-accent" : ""
                      }`}
                    >
                      {lead.fit ?? "–"}
                    </td>
                    <td className="num align-top">
                      <div className="flex justify-end gap-1">
                        <form action={tailorResumeAction}>
                          <input type="hidden" name="source" value="lead" />
                          <input type="hidden" name="id" value={lead.id} />
                          <button type="submit" className="crm-btn crm-btn-quiet" aria-label={`Tailored CV: ${lead.company}`}>
                            CV
                          </button>
                        </form>
                        {NEXT_STATUS[lead.status].map((next) => (
                          <form key={next.status} action={setLeadStatusAction}>
                            <input type="hidden" name="id" value={lead.id} />
                            <input type="hidden" name="status" value={next.status} />
                            <input type="hidden" name="back" value={here} />
                            <button
                              type="submit"
                              className="crm-btn crm-btn-quiet"
                              aria-label={`${next.label}: ${lead.company}`}
                            >
                              {next.label}
                            </button>
                          </form>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <ScanPanel
        kind="clients"
        hint={`Companies hiring for automation or AI roles have the need right now. Save searches for those roles; each scan turns the companies behind the postings into leads, scores the ones with a named contact and drafts their message in style A or B, assigned at random. Leads scoring below ${MIN_LEAD_FIT} go to Discarded.`}
      />
    </>
  );
}
