"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Tab = { href: string; label: string };

/** Pestañas de las herramientas de una categoría. La primera pestaña es la portada de la categoría. */
export default function SectionTabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  const pathname = usePathname();
  const home = tabs[0]?.href;

  return (
    <nav aria-label={label} className="-mx-1 mb-8 flex gap-1 overflow-x-auto border-b border-line px-1 print:hidden">
      {tabs.map(({ href, label: text }) => {
        const active = href === home ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-3 text-sm whitespace-nowrap transition-colors ${
              active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg"
            }`}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );
}
