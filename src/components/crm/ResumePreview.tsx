import type { ReactNode } from "react";
import type { ResumeData } from "@/lib/crm/resume-schema";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      <h2 className="mb-1.5 border-b border-neutral-400 pb-0.5 text-[11px] font-semibold tracking-[0.14em] text-neutral-900 uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

function dates(start: string, end: string): string {
  return [start, end].filter(Boolean).join(" – ");
}

/**
 * Hoja de vida en una columna, sin tablas ni gráficos: el formato que mejor
 * leen los sistemas de selección (ATS) y que se imprime bien en carta o A4.
 */
export default function ResumePreview({ data }: { data: ResumeData }) {
  const { basics } = data;
  const contact = [basics.location, basics.email, basics.phone, basics.website, basics.linkedin, basics.github].filter(
    Boolean,
  );

  return (
    <article className="mx-auto w-full max-w-[816px] bg-white px-10 py-9 font-sans text-[12.5px] leading-[1.45] text-neutral-800 shadow-xl print:max-w-none print:p-0 print:shadow-none">
      <header className="text-center">
        <h1 className="text-[24px] leading-tight font-semibold tracking-tight text-neutral-950">{basics.name}</h1>
        {basics.label && <p className="mt-0.5 text-[13.5px] text-neutral-700">{basics.label}</p>}
        {contact.length > 0 && <p className="mt-1.5 text-[11.5px] text-neutral-600">{contact.join("  ·  ")}</p>}
      </header>

      {basics.summary && (
        <Section title="Summary">
          <p>{basics.summary}</p>
        </Section>
      )}

      {data.skills.length > 0 && (
        <Section title="Skills">
          <ul className="space-y-0.5">
            {data.skills.map((group) => (
              <li key={group.name}>
                <span className="font-semibold text-neutral-900">{group.name}:</span> {group.keywords.join(", ")}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {data.work.length > 0 && (
        <Section title="Experience">
          <div className="space-y-3">
            {data.work.map((job, i) => (
              <div key={`${job.company}-${job.position}-${i}`} className="break-inside-avoid">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="font-semibold text-neutral-950">
                    {job.position}
                    {job.company && <span className="font-normal text-neutral-700"> · {job.company}</span>}
                  </p>
                  <p className="shrink-0 text-[11.5px] text-neutral-600">{dates(job.start, job.end)}</p>
                </div>
                {job.location && <p className="text-[11.5px] text-neutral-600">{job.location}</p>}
                {job.highlights.length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {job.highlights.map((item, n) => (
                      <li key={n}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {data.projects.length > 0 && (
        <Section title="Projects">
          <div className="space-y-2.5">
            {data.projects.map((project, i) => (
              <div key={`${project.name}-${i}`} className="break-inside-avoid">
                <p>
                  <span className="font-semibold text-neutral-950">{project.name}</span>
                  {project.url && <span className="text-neutral-600"> · {project.url}</span>}
                </p>
                {project.description && <p>{project.description}</p>}
                {project.highlights.length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {project.highlights.map((item, n) => (
                      <li key={n}>{item}</li>
                    ))}
                  </ul>
                )}
                {project.stack.length > 0 && (
                  <p className="mt-0.5 text-[11.5px] text-neutral-600">{project.stack.join(", ")}</p>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {data.education.length > 0 && (
        <Section title="Education">
          <ul className="space-y-0.5">
            {data.education.map((item, i) => (
              <li key={`${item.institution}-${i}`} className="flex items-baseline justify-between gap-4">
                <span>
                  <span className="font-semibold text-neutral-900">{item.institution}</span>
                  {item.area && ` · ${item.area}`}
                </span>
                <span className="shrink-0 text-[11.5px] text-neutral-600">{dates(item.start, item.end)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {data.languages.length > 0 && (
        <Section title="Languages">
          <p>
            {data.languages.map((item) => (item.fluency ? `${item.language} (${item.fluency})` : item.language)).join(", ")}
          </p>
        </Section>
      )}
    </article>
  );
}
