"use client";

import { useMemo, useState } from "react";
import { ResumeData } from "@/lib/crm/resume-schema";
import { downloadResumePdf } from "@/lib/crm/resume-pdf";
import CopyButton from "./CopyButton";
import PrintButton from "./PrintButton";
import ResumePreview from "./ResumePreview";

/**
 * Editor de una hoja de vida: el contenido (JSON) a la izquierda y la vista
 * previa a la derecha, que se actualiza al escribir. Al imprimir solo sale la hoja.
 */
export default function ResumeEditor({
  id,
  initial,
  saveAction,
}: {
  id: number;
  initial: string;
  saveAction: (form: FormData) => Promise<void>;
}) {
  const [text, setText] = useState(initial);

  const result = useMemo(() => {
    try {
      const parsed = ResumeData.safeParse(JSON.parse(text));
      if (parsed.success) return { data: parsed.data, error: null };
      const issue = parsed.error.issues[0];
      return { data: null, error: `${issue.path.join(".") || "root"}: ${issue.message}` };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : "Invalid JSON" };
    }
  }, [text]);

  // Mientras el JSON tiene un error se sigue mostrando la última versión válida.
  const [lastValid, setLastValid] = useState(result.data);
  if (result.data && result.data !== lastValid) setLastValid(result.data);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] print:block">
      <form action={saveAction} className="flex flex-col gap-3 print:hidden">
        <input type="hidden" name="id" value={id} />
        <label htmlFor="resume-data" className="crm-label">
          Content
        </label>
        <textarea
          id="resume-data"
          name="data"
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck={false}
          className="crm-input h-[70vh] resize-y font-mono text-xs leading-relaxed"
        />
        {result.error ? (
          <p role="alert" className="text-sm text-red-300">
            {result.error}
          </p>
        ) : (
          <p className="text-muted text-sm">The preview updates as you type.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="crm-btn" disabled={Boolean(result.error)}>
            Save
          </button>
          <button
            type="button"
            className="crm-btn"
            disabled={!lastValid}
            onClick={() => lastValid && downloadResumePdf(lastValid)}
          >
            Download PDF
          </button>
          <PrintButton />
        </div>
        {lastValid && (
          <div className="crm-card space-y-4">
            <p className="crm-label">For the application form</p>
            {[
              { name: "Headline", value: lastValid.basics.label },
              { name: "Summary", value: lastValid.basics.summary },
              { name: "Cover letter", value: lastValid.coverLetter },
            ].map((field) => (
              <div key={field.name}>
                <div className="mb-1 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">{field.name}</p>
                  {field.value && <CopyButton text={field.value} label="Copy" />}
                </div>
                <p className="text-muted text-sm whitespace-pre-line">
                  {field.value ||
                    (field.name === "Cover letter"
                      ? "Not written yet. Press CV again on the posting to add it."
                      : "Empty.")}
                </p>
              </div>
            ))}
          </div>
        )}
        <details className="text-muted text-sm">
          <summary className="cursor-pointer hover:text-fg">Fields you can use</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <code>basics</code>: name, label (headline), email, phone, location, website, linkedin, github, summary
            </li>
            <li>
              <code>skills</code>: groups with a name and a list of keywords
            </li>
            <li>
              <code>work</code>: position, company, location, start, end, highlights (one achievement per line)
            </li>
            <li>
              <code>projects</code>: name, description, url, highlights, stack
            </li>
            <li>
              <code>education</code>: institution, area, start, end
            </li>
            <li>
              <code>languages</code>: language, fluency
            </li>
            <li>
              <code>coverLetter</code>: text for the application form; it is not part of the PDF
            </li>
          </ul>
        </details>
      </form>

      <div className="rounded-2xl bg-neutral-200 p-4 sm:p-6 print:rounded-none print:bg-white print:p-0">
        {lastValid ? <ResumePreview data={lastValid} /> : <p className="text-sm text-neutral-700">Fix the content to see the preview.</p>}
      </div>
    </div>
  );
}
