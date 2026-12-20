import type { ReactNode } from "react";
import type { Site } from "@/content/site";
import MarkLoaded from "@/components/MarkLoaded";
import WhatsAppButton from "@/components/WhatsAppButton";

/**
 * Marco de las páginas del blog: cabecera, pie con llamada a la acción y botón de WhatsApp.
 * Los enlaces son `<a>` normales (recarga completa), igual que el cambio de idioma del inicio.
 * `switchHref` es la misma página en el otro idioma.
 */
export default function BlogChrome({
  site,
  switchHref,
  children,
}: {
  site: Site;
  switchHref: string;
  children: ReactNode;
}) {
  const otherLocale = site.locale === "es" ? "en" : "es";
  const whatsapp = site.socials.find((item) => item.label === "WhatsApp");
  const link = "link-underline text-xs font-semibold uppercase tracking-[0.18em]";

  return (
    <>
      <MarkLoaded />
      <header className="sticky top-0 z-[100] border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="flex items-center justify-between gap-6 px-6 py-4 md:px-10">
          <a
            href={`/${site.locale}`}
            className="font-display text-lg font-semibold uppercase tracking-tight"
            aria-label={`${site.name} · ${site.blog.home}`}
          >
            {site.firstName[0]}
            {site.lastName[0]}
            <span className="text-accent">.</span>
          </a>
          <nav aria-label="Blog" className="flex items-center gap-6">
            <a href={`/${site.locale}`} className={`${link} hidden text-muted hover:text-fg sm:inline`}>
              {site.blog.home}
            </a>
            <a href={`/${site.locale}/blog`} className={`${link} text-muted hover:text-fg`}>
              {site.blog.label}
            </a>
            <a
              href={switchHref}
              hrefLang={otherLocale}
              className={link}
              aria-label={otherLocale === "en" ? "Switch to English" : "Cambiar a español"}
            >
              {site.ui.switchLang}
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1" data-no-repel>
        {children}
      </main>

      <footer className="mt-24 border-t border-line px-6 md:px-10" data-no-repel>
        <div className="mx-auto max-w-3xl py-16 text-center">
          <h2 className="font-display text-3xl leading-tight font-semibold tracking-tight md:text-4xl">
            {site.blog.ctaTitle}
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted">{site.blog.ctaText}</p>
          {whatsapp && (
            <a
              href={whatsapp.href}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-bg transition-transform duration-500 ease-out-expo hover:scale-[1.04]"
            >
              {site.blog.ctaButton}
            </a>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-line py-8 text-xs uppercase tracking-[0.18em] text-muted">
          <a href={`/${site.locale}`} className="link-underline text-fg">
            {site.name}
          </a>
          <ul className="flex flex-wrap gap-5">
            {site.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noreferrer" className="link-underline text-fg">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>

      {whatsapp && <WhatsAppButton href={whatsapp.href} label={site.blog.ctaButton} />}
    </>
  );
}
