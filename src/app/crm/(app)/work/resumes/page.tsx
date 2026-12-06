import type { Metadata } from "next";
import Link from "next/link";
import { archiveResumeAction, createResumeAction } from "@/app/crm/work-actions";
import { ErrorNotice, PageTitle, SectionTitle, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { listResumes } from "@/lib/crm/work";

export const metadata: Metadata = { title: "Resumes" };

export default async function Page({ searchParams }: { searchParams: PageSearchParams }) {
  const [params, resumes] = await Promise.all([searchParams, listResumes()]);

  return (
    <>
      <PageTitle title="Resumes" />
      <ErrorNotice message={firstParam(params.e)} />

      <section className="mb-12">
        <SectionTitle>Your versions</SectionTitle>
        <div className="crm-card mb-4 overflow-x-auto">
          {resumes.length === 0 ? (
            <p className="text-muted text-sm">
              Add one entry per version of your resume (for example: Forward Deployed Engineer, AI automation,
              Full-stack). Each job is matched to the version that fits it best.
            </p>
          ) : (
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Resume</th>
                  <th>Targets</th>
                  <th>File</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {resumes.map((resume) => (
                  <tr key={resume.id}>
                    <td className="whitespace-nowrap font-medium">
                      <Link href={`/crm/work/resumes/${resume.id}`} className="underline">
                        {resume.name}
                      </Link>
                    </td>
                    <td className="text-muted">{resume.focus}</td>
                    <td className="whitespace-nowrap">
                      {resume.url ? (
                        <a href={resume.url} target="_blank" rel="noreferrer" className="underline">
                          Open
                        </a>
                      ) : (
                        <span className="text-muted">No link</span>
                      )}
                    </td>
                    <td className="num">
                      <div className="flex justify-end gap-1">
                      <Link href={`/crm/work/resumes/${resume.id}`} className="crm-btn crm-btn-quiet">
                        Preview and edit
                      </Link>
                      <form action={archiveResumeAction}>
                        <input type="hidden" name="id" value={resume.id} />
                        <button type="submit" className="crm-btn crm-btn-quiet" aria-label={`Archive ${resume.name}`}>
                          Archive
                        </button>
                      </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <form action={createResumeAction} className="crm-card grid gap-4 lg:grid-cols-4 lg:items-end">
          <div>
            <label htmlFor="resume-name" className="crm-label">
              New resume
            </label>
            <input
              id="resume-name"
              name="name"
              className="crm-input"
              placeholder="Forward Deployed Engineer"
              autoComplete="off"
              required
            />
          </div>
          <div className="lg:col-span-2">
            <label htmlFor="resume-focus" className="crm-label">
              What roles it targets
            </label>
            <input
              id="resume-focus"
              name="focus"
              className="crm-input"
              placeholder="Customer-facing AI agent roles: discovery, integrations, production ownership"
              autoComplete="off"
              required
            />
          </div>
          <div>
            <label htmlFor="resume-url" className="crm-label">
              Link to the file (optional)
            </label>
            <input id="resume-url" name="url" type="url" className="crm-input" placeholder="https://…" autoComplete="off" />
          </div>
          <div className="lg:col-span-4">
            <button type="submit" className="crm-btn">
              Add resume
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
