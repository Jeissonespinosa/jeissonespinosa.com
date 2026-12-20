import type { Metadata } from "next";
import Link from "next/link";
import {
  addJobAction,
  analyzeJobsAction,
  rematchJobsAction,
  setJobStatusAction,
  tailorResumeAction,
} from "@/app/crm/work-actions";
import ScanPanel from "@/components/crm/ScanPanel";
import SubmitButton from "@/components/crm/SubmitButton";
import { ErrorNotice, PageTitle, SectionTitle, firstParam, type PageSearchParams } from "@/components/crm/ui";
import {
  JOB_STATUSES,
  MIN_FIT,
  SEGMENTS,
  SEGMENT_LABEL,
  STATUS_LABEL,
  countryOf,
  jobCounts,
  listJobs,
  type JobStatus,
  type Segment,
} from "@/lib/crm/work";

export const metadata: Metadata = { title: "Jobs" };

// Las acciones de esta página llaman a Claude para analizar ofertas.
export const maxDuration = 300;

const NEXT_STATUS: Record<JobStatus, { status: JobStatus; label: string }[]> = {
  new: [
    { status: "saved", label: "Save" },
    { status: "applied", label: "Applied" },
    { status: "discarded", label: "Discard" },
  ],
  saved: [
    { status: "applied", label: "Applied" },
    { status: "discarded", label: "Discard" },
  ],
  applied: [{ status: "saved", label: "Undo" }],
  discarded: [{ status: "new", label: "Restore" }],
};

function fitClass(fit: number): string {
  if (fit >= 70) return "text-accent";
  if (fit >= 45) return "text-fg";
  return "text-muted";
}

export default async function Page({ searchParams }: { searchParams: PageSearchParams }) {
  const params = await searchParams;
  const statusParam = firstParam(params.status);
  const segmentParam = firstParam(params.segment);
  const status: JobStatus = JOB_STATUSES.includes(statusParam as JobStatus) ? (statusParam as JobStatus) : "new";
  const segment = SEGMENTS.includes(segmentParam as Segment) ? (segmentParam as Segment) : undefined;

  const contactOnly = firstParam(params.contact) === "1";

  const [all, counts] = await Promise.all([listJobs({ status, segment }), jobCounts()]);
  // Países presentes en esta lista, del que más ofertas tiene al que menos.
  const byCountry = new Map<string, number>();
  for (const job of all) byCountry.set(countryOf(job.location), (byCountry.get(countryOf(job.location)) ?? 0) + 1);
  const countries = [...byCountry.entries()].sort((a, b) => b[1] - a[1]);
  const countryParam = firstParam(params.country);
  const country = countryParam && byCountry.has(countryParam) ? countryParam : null;
  const inCountry = all.filter((job) => !country || countryOf(job.location) === country);
  const jobs = inCountry.filter((job) => !contactOnly || job.contact_name);

  const link = (next: { status?: JobStatus; segment?: Segment | null; country?: string | null; contact?: boolean }) => {
    const query = new URLSearchParams({ status: next.status ?? status });
    const nextSegment = next.segment === null ? undefined : (next.segment ?? segment);
    if (nextSegment) query.set("segment", nextSegment);
    const nextCountry = next.country === undefined ? country : next.country;
    if (nextCountry) query.set("country", nextCountry);
    if (next.contact ?? contactOnly) query.set("contact", "1");
    return `/crm/work/jobs?${query}`;
  };
  const here = link({});
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs whitespace-nowrap transition-colors ${
      active ? "border-fg bg-fg text-bg" : "border-line text-muted hover:text-fg"
    }`;

  return (
    <>
      <PageTitle title="Jobs">
        <div className="flex flex-wrap gap-2">
          {counts.pending > 0 && (
            <form action={analyzeJobsAction}>
              <SubmitButton pending="Analyzing… up to 4 minutes">Analyze {counts.pending} pending</SubmitButton>
            </form>
          )}
          <form action={rematchJobsAction}>
            <SubmitButton className="crm-btn crm-btn-quiet" pending="Scoring…" title="Scores the open jobs again from scratch">
              Score again
            </SubmitButton>
          </form>
        </div>
      </PageTitle>
      <ErrorNotice message={firstParam(params.e)} />

      <div className="mb-4 flex flex-wrap gap-2">
        {JOB_STATUSES.map((value) => (
          <Link key={value} href={link({ status: value })} className={chip(value === status)}>
            {STATUS_LABEL[value]} · {counts[value]}
          </Link>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={link({ segment: null })} className={chip(!segment)}>
          All segments
        </Link>
        {SEGMENTS.map((value) => (
          <Link key={value} href={link({ segment: value })} className={chip(value === segment)}>
            {SEGMENT_LABEL[value]}
          </Link>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="crm-label mr-1 mb-0">Country</span>
        <Link href={link({ country: null })} className={chip(country === null)}>
          All · {all.length}
        </Link>
        {countries.map(([name, count]) => (
          <Link key={name} href={link({ country: name })} className={chip(name === country)}>
            {name} · {count}
          </Link>
        ))}
        <span className="crm-label mr-1 mb-0 ml-4">Contact</span>
        <Link href={link({ contact: !contactOnly })} className={chip(contactOnly)} aria-pressed={contactOnly}>
          With a named contact · {inCountry.filter((job) => job.contact_name).length}
        </Link>
      </div>

      <section className="mb-12">
        <div className="crm-card overflow-x-auto">
          {jobs.length === 0 ? (
            <p className="text-muted text-sm">No jobs here yet.</p>
          ) : (
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Job</th>
                  <th>Country</th>
                  <th>Segment</th>
                  <th className="num">Fit</th>
                  <th>Contact</th>
                  <th>Tailored CV</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="min-w-64">
                      <a href={job.url} target="_blank" rel="noreferrer" className="font-medium underline">
                        {job.title}
                      </a>
                      <span className="text-muted block text-xs">
                        {[job.company, job.location, job.posted_on && `posted ${job.posted_on}`].filter(Boolean).join(" · ")}
                      </span>
                      {job.reason && <span className="text-muted mt-1 block max-w-xl text-xs">{job.reason}</span>}
                    </td>
                    <td className="whitespace-nowrap">{countryOf(job.location)}</td>
                    <td className="text-muted whitespace-nowrap">
                      {job.segment ? SEGMENT_LABEL[job.segment] : "Pending"}
                    </td>
                    <td className={`num font-medium ${job.fit === null ? "text-muted" : fitClass(job.fit)}`}>
                      {job.fit ?? "–"}
                    </td>
                    <td>
                      {job.contact_name ? (
                        <>
                          {job.contact_url ? (
                            <a href={job.contact_url} target="_blank" rel="noreferrer" className="underline">
                              {job.contact_name}
                            </a>
                          ) : (
                            job.contact_name
                          )}
                          <span className="text-muted block max-w-56 truncate text-xs">{job.contact_title}</span>
                        </>
                      ) : (
                        <span className="text-muted">–</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {job.resume_id ? (
                        <Link href={`/crm/work/resumes/${job.resume_id}`} className="text-accent underline">
                          Open CV
                        </Link>
                      ) : (
                        <form action={tailorResumeAction}>
                          <input type="hidden" name="id" value={job.id} />
                          <input type="hidden" name="back" value={here} />
                          <SubmitButton
                            className="crm-btn crm-btn-quiet"
                            pending="Writing… about a minute"
                            aria-label={`Write tailored CV: ${job.title}`}
                          >
                            Write CV
                          </SubmitButton>
                        </form>
                      )}
                    </td>
                    <td className="num">
                      <div className="flex justify-end gap-1">
                        {NEXT_STATUS[job.status].map((next) => (
                          <form key={next.status} action={setJobStatusAction}>
                            <input type="hidden" name="id" value={job.id} />
                            <input type="hidden" name="status" value={next.status} />
                            <input type="hidden" name="back" value={here} />
                            <button
                              type="submit"
                              className="crm-btn crm-btn-quiet"
                              aria-label={`${next.label}: ${job.title}`}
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
        kind="jobs"
        hint="Save the searches you care about. Each scan reads them on LinkedIn through Apify, keeps the postings from the last 7 days that are not here yet, and scores them."
      />

      <section className="mb-12">
        <SectionTitle>Add a job by hand</SectionTitle>
        <form action={addJobAction} className="crm-card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label htmlFor="job-url" className="crm-label">
              Link to the posting
            </label>
            <input
              id="job-url"
              name="url"
              type="url"
              className="crm-input"
              placeholder="https://www.linkedin.com/jobs/view/…"
              autoComplete="off"
              required
            />
          </div>
          <div className="lg:col-span-2">
            <label htmlFor="job-title" className="crm-label">
              Job title
            </label>
            <input id="job-title" name="title" className="crm-input" autoComplete="off" required />
          </div>
          <div>
            <label htmlFor="job-company" className="crm-label">
              Company
            </label>
            <input id="job-company" name="company" className="crm-input" autoComplete="off" />
          </div>
          <div>
            <label htmlFor="job-location" className="crm-label">
              Location
            </label>
            <input id="job-location" name="location" className="crm-input" placeholder="Remote · Colombia" autoComplete="off" />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor="job-description" className="crm-label">
              Description (paste the posting text)
            </label>
            <textarea id="job-description" name="description" className="crm-input" rows={5} />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <button type="submit" className="crm-btn">
              Add and analyze
            </button>
          </div>
        </form>
      </section>

      <section>
        <SectionTitle>Import from another tool</SectionTitle>
        <div className="crm-card text-muted space-y-3 text-sm">
          <p>
            Any other automation (n8n, a script) can also send postings here; they are scored on arrival. Postings already
            in the list or older than 7 days are skipped, and those scoring below {MIN_FIT} go straight to Discarded.
          </p>
          <p>
            <span className="text-fg">POST</span>{" "}
            <code className="text-fg">https://www.jeissonespinosa.com/api/work/jobs?token=WORK_INGEST_SECRET</code>
          </p>
          <p>
            Body: a JSON array of postings, or <code>{"{ \"jobs\": [...] }"}</code>. Each posting needs{" "}
            <code>title</code> and <code>url</code>; <code>company</code>, <code>location</code>,{" "}
            <code>description</code>, <code>postedAt</code>, <code>id</code> and the poster (<code>jobPosterName</code>,{" "}
            <code>jobPosterTitle</code>, <code>jobPosterProfileUrl</code>) are optional. The field names of the
            common Apify LinkedIn job actors are accepted as they come.
          </p>
        </div>
      </section>
    </>
  );
}
