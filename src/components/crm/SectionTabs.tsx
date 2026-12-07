"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Tab = { href: string; label: string; exact?: boolean };

/** Pestañas de las herramientas de una categoría. `exact` marca la portada, que no debe activarse en sus subrutas. */
export default function SectionTabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="-mx-1 mb-8 flex gap-1 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none] border-line px-1 print:hidden">
      {tabs.map(({ href, label: text, exact }) => {
        const active = pathname === href || (!exact && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`border-b-2 px-3 py-3 text-sm whitespace-nowrap transition-colors ${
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
