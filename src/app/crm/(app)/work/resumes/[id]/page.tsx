import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { saveResumeAction } from "@/app/crm/work-actions";
import ResumeEditor from "@/components/crm/ResumeEditor";
import { ErrorNotice, PageTitle, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { getResume } from "@/lib/crm/work";

export const metadata: Metadata = { title: "Resume" };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: PageSearchParams;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const resume = /^\d+$/.test(id) ? await getResume(Number(id)) : null;
  if (!resume) notFound();

  return (
    <>
      <div className="print:hidden">
        <Link href="/crm/work/resumes" className="text-muted text-sm hover:text-fg">
          ← All resumes
        </Link>
        <PageTitle title={resume.name} />
        <p className="text-muted -mt-4 mb-6 max-w-3xl text-sm">{resume.focus}</p>
        <ErrorNotice message={firstParam(query.e)} />
      </div>
      <ResumeEditor id={resume.id} initial={JSON.stringify(resume.data, null, 2)} saveAction={saveResumeAction} />
    </>
  );
}
