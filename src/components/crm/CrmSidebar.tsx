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

// Cada entrada es una categoría del panel; sus herramientas viven como pestañas dentro de su vista.
const tools: Tool[] = [
  {
    href: "/crm/finanzas",
    label: "Finance",
    icon: (
      <Icon>
        <rect x="3" y="6" width="18" height="13" rx="2.5" />
        <path d="M3 10.5h18" />
        <path d="M7 15h3" />
      </Icon>
    ),
  },
  {
    href: "/crm/nutricion",
    label: "Nutrition",
    icon: (
      <Icon>
        <path d="M12 8c-1.6-1.6-4-1.7-5.6-.3C4.6 9.3 4.6 12.4 6 15.200c1.2 2.4 2.9 4.3 4.4 4.3.6 0 1-.3 1.6-.3s1 .3 1.6.3c1.5 0 3.2-1.9 4.4-4.3 1.4-2.8 1.4-5.9-.4-7.500C16 6.3 13.6 6.4 12 8Z" />
        <path d="M12 8c0-1.8.8-3.2 2.5-4" />
      </Icon>
    ),
  },
  {
    href: "/crm/marca-personal",
    label: "Personal brand",
    icon: (
      <Icon>
        <circle cx="12" cy="9" r="3.5" />
        <path d="M5.5 19.5c.8-3 3.4-4.5 6.5-4.5s5.700 1.5 6.5 4.5" />
        <path d="M18.5 4.5v3M17 6h3" />
      </Icon>
    ),
  },
  {
    href: "/crm/work",
    label: "Work",
    icon: (
      <Icon>
        <rect x="3" y="7.5" width="18" height="12" rx="2.5" />
        <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5" />
        <path d="M3 13h18" />
      </Icon>
    ),
  },
  {
    href: "/crm/clients",
    label: "Clients",
    icon: (
      <Icon>
        <circle cx="9" cy="9" r="3" />
        <path d="M3.5 19c.6-2.8 2.8-4.2 5.5-4.2s4.900 1.400 5.500 4.200" />
        <circle cx="17" cy="10" r="2.300" />
        <path d="M16.500 14.900c2 .2 3.500 1.400 4 3.600" />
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
          aria-label="Open menu"
          aria-expanded={mobileOpen}
          className="-ml-1.5 rounded-lg p-1.5 text-muted hover:text-fg"
        >
          <Icon>
            <path d="M4 7h16M4 12h16M4 17h16" />
          </Icon>
        </button>
        <span className="font-display text-lg font-semibold tracking-tight">Dashboard</span>
      </header>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close menu"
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
          <span className={`pl-2 font-display text-xl font-semibold tracking-tight ${labelClass}`}>Dashboard</span>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand menu" : "Collapse menu"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand menu" : "Collapse menu"}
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
            aria-label="Close menu"
            className="rounded-lg p-2 text-muted hover:text-fg lg:hidden"
          >
            <Icon>
              <path d="m6 6 12 12M18 6 6 18" />
            </Icon>
          </button>
        </div>

        <nav aria-label="Categories" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-2">
          {tools.map(({ href, label, icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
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
            title={collapsed ? "Log out" : undefined}
            className={`${itemBase} w-full cursor-pointer text-muted hover:bg-fg/5 hover:text-fg ${
              collapsed ? "lg:justify-center lg:px-0" : ""
            }`}
          >
            <Icon>
              <path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14" />
              <path d="M10 8.5 6.5 12l3.5 3.5M6.5 12H15" />
            </Icon>
            <span className={labelClass}>Log out</span>
          </button>
        </form>
      </aside>
    </>
  );
}
