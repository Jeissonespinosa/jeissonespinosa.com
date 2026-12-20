import { createSearchAction, deleteSearchAction, scanAction } from "@/app/crm/scan-actions";
import SubmitButton from "./SubmitButton";
import { latestScan, listSearches, type ScanKind } from "@/lib/crm/scan";
import { SectionTitle } from "./ui";

/** Búsquedas de LinkedIn guardadas y el botón que las ejecuta en Apify. */
export default async function ScanPanel({ kind, hint }: { kind: ScanKind; hint: string }) {
  const [searches, scan] = await Promise.all([listSearches(kind), latestScan(kind)]);
  const running = scan?.status === "running";

  return (
    <section className="mb-12">
      <SectionTitle>LinkedIn searches</SectionTitle>
      <div className="crm-card mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted max-w-2xl text-sm">
            {running
              ? "A scan is still running in Apify. Check again in a minute to bring in the results."
              : scan?.status === "done"
                ? `Last scan: ${scan.found ?? 0} postings read, ${scan.added ?? 0} new.`
                : scan?.status === "failed"
                  ? "The last scan failed in Apify."
                  : hint}
          </p>
          <div className="flex flex-wrap gap-2">
            <form action={scanAction}>
              <input type="hidden" name="kind" value={kind} />
              <SubmitButton
                className="crm-btn"
                disabled={!running && searches.length === 0}
                pending="Scanning… this takes a few minutes"
              >
                {running ? "Check results" : "Scan now"}
              </SubmitButton>
            </form>
          </div>
        </div>
        {searches.length > 0 && (
          <ul className="mt-4">
            {searches.map((search) => (
              <li key={search.id} className="border-line flex items-center justify-between gap-4 border-t py-2.5 text-sm">
                <a href={search.url} target="_blank" rel="noreferrer" className="underline">
                  {search.label}
                </a>
                <form action={deleteSearchAction}>
                  <input type="hidden" name="kind" value={kind} />
                  <input type="hidden" name="id" value={search.id} />
                  <button type="submit" className="crm-btn crm-btn-quiet" aria-label={`Delete search ${search.label}`}>
                    Delete
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form action={createSearchAction} className="crm-card grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
        <input type="hidden" name="kind" value={kind} />
        <div className="lg:col-span-2">
          <label htmlFor={`${kind}-keywords`} className="crm-label">
            New search: keywords
          </label>
          <input
            id={`${kind}-keywords`}
            name="keywords"
            className="crm-input"
            placeholder="Forward Deployed Engineer"
            autoComplete="off"
          />
        </div>
        <div>
          <label htmlFor={`${kind}-location`} className="crm-label">
            Location
          </label>
          <input id={`${kind}-location`} name="location" className="crm-input" placeholder="Colombia" autoComplete="off" />
        </div>
        <div>
          <label htmlFor={`${kind}-posted`} className="crm-label">
            Posted in the last
          </label>
          <select id={`${kind}-posted`} name="posted" className="crm-input" defaultValue="week">
            <option value="day">24 hours</option>
            <option value="week">Week</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2 lg:col-span-4">
          <input type="checkbox" name="remote" value="1" defaultChecked className="size-4 accent-[var(--color-accent)]" />
          Remote only
        </label>
        <div className="sm:col-span-2 lg:col-span-4">
          <label htmlFor={`${kind}-url`} className="crm-label">
            Or paste a LinkedIn jobs search link (replaces the fields above)
          </label>
          <input
            id={`${kind}-url`}
            name="url"
            type="url"
            className="crm-input"
            placeholder="https://www.linkedin.com/jobs/search/?keywords=…"
            autoComplete="off"
          />
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <button type="submit" className="crm-btn">
            Save search
          </button>
        </div>
      </form>
    </section>
  );
}
