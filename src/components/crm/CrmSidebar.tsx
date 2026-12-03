"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { SIDEBAR_COOKIE } from "./sidebar-cookie";

type Tool = { href: string; label: string; icon: ReactNode };

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

// Para sumar una herramienta nueva al CRM basta con agregarla a esta lista.
const tools: Tool[] = [
  {
    href: "/crm",
    label: "Resumen",
    icon: (
      <Icon>
        <rect x="3.5" y="3.5" width="7" height="8" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="5" rx="1.5" />
        <rect x="13.5" y="12.5" width="7" height="8" rx="1.5" />
        <rect x="3.5" y="15.5" width="7" height="5" rx="1.5" />
      </Icon>
    ),
  },
  {
    href: "/crm/movimientos",
    label: "Movimientos",
    icon: (
      <Icon>
        <path d="M7 4v16m0 0-3.5-3.5M7 20l3.5-3.5" />
        <path d="M17 20V4m0 0-3.5 3.5M17 4l3.5 3.5" />
      </Icon>
    ),
  },
  {
    href: "/crm/cuentas",
    label: "Cuentas y deudas",
    icon: (
      <Icon>
        <rect x="3" y="6" width="18" height="13" rx="2.5" />
        <path d="M3 10.5h18" />
        <path d="M7 15h3" />
      </Icon>
    ),
  },
  {
    href: "/crm/cobros",
    label: "Cobros",
    icon: (
      <Icon>
        <path d="M6.5 3.5h8l3.5 3.5v13.5h-11.5z" />
        <path d="M14.5 3.5V7H18" />
        <path d="M9.5 12h5M9.5 16h5" />
      </Icon>
    ),
  },
  {
    href: "/crm/ajustes",
    label: "Ajustes",
    icon: (
      <Icon>
        <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="17" r="2" />
      </Icon>
    ),
  },
];

const itemBase =
  "flex h-10 items-center gap-3 rounded-lg px-2.5 text-sm whitespace-nowrap transition-colors";

export default function CrmSidebar({
  initialCollapsed,
  logoutAction,
}: {
  initialCollapsed: boolean;
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "1" : "0"}; path=/crm; max-age=31536000; samesite=lax`;
  }

  // En móvil el menú siempre se muestra completo; el colapso solo aplica desde `lg`.
  const labelClass = collapsed ? "lg:hidden" : "";

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-bg px-4 py-3 lg:hidden print:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={mobileOpen}
          className="-ml-1.5 rounded-lg p-1.5 text-muted hover:text-fg"
        >
          <Icon>
            <path d="M4 7h16M4 12h16M4 17h16" />
          </Icon>
        </button>
        <span className="font-display text-lg font-semibold tracking-tight">Finanzas</span>
      </header>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-bg-2 transition-[width,translate] duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:shrink-0 lg:translate-x-0 print:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "lg:w-[4.25rem]" : "lg:w-60"}`}
      >
        <div className={`flex h-16 items-center gap-2 px-3 ${collapsed ? "lg:justify-center" : "justify-between"}`}>
          <span className={`pl-2 font-display text-xl font-semibold tracking-tight ${labelClass}`}>Finanzas</span>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Desplegar menú" : "Colapsar menú"}
            aria-expanded={!collapsed}
            title={collapsed ? "Desplegar menú" : "Colapsar menú"}
            className="hidden rounded-lg p-2 text-muted transition-colors hover:bg-fg/5 hover:text-fg lg:block"
          >
            <Icon>
              <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
              <path d="M9.5 4.5v15" />
              <path d={collapsed ? "m13.5 9.5 2.5 2.5-2.5 2.5" : "m16 9.5-2.5 2.5 2.5 2.5"} />
            </Icon>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar menú"
            className="rounded-lg p-2 text-muted hover:text-fg lg:hidden"
          >
            <Icon>
              <path d="m6 6 12 12M18 6 6 18" />
            </Icon>
          </button>
        </div>

        <nav aria-label="Herramientas" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-2">
          {tools.map(({ href, label, icon }) => {
            const active = href === "/crm" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                title={collapsed ? label : undefined}
                className={`${itemBase} ${collapsed ? "lg:justify-center lg:px-0" : ""} ${
                  active ? "bg-fg text-bg" : "text-muted hover:bg-fg/5 hover:text-fg"
                }`}
              >
                {icon}
                <span className={labelClass}>{label}</span>
              </Link>
            );
          })}
        </nav>

        <form action={logoutAction} className="border-t border-line p-3">
          <button
            type="submit"
            title={collapsed ? "Salir" : undefined}
            className={`${itemBase} w-full cursor-pointer text-muted hover:bg-fg/5 hover:text-fg ${
              collapsed ? "lg:justify-center lg:px-0" : ""
            }`}
          >
            <Icon>
              <path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14" />
              <path d="M10 8.5 6.5 12l3.5 3.5M6.5 12H15" />
            </Icon>
            <span className={labelClass}>Salir</span>
          </button>
        </form>
      </aside>
    </>
  );
}
