"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/crm", label: "Resumen" },
  { href: "/crm/movimientos", label: "Movimientos" },
  { href: "/crm/cuentas", label: "Cuentas y deudas" },
  { href: "/crm/cobros", label: "Cobros" },
  { href: "/crm/ajustes", label: "Ajustes" },
];

export default function CrmNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Secciones" className="-mx-1 flex gap-1 overflow-x-auto">
      {links.map(({ href, label }) => {
        const active = href === "/crm" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3.5 py-2 text-sm whitespace-nowrap transition-colors ${
              active ? "bg-fg text-bg" : "text-muted hover:text-fg"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
