import type { Metadata } from "next";
import type { ReactNode } from "react";
import SectionTabs from "@/components/crm/SectionTabs";

export const metadata: Metadata = { title: { default: "Finanzas", template: "%s · Finanzas" } };

const tabs = [
  { href: "/crm/finanzas", label: "Resumen", exact: true },
  { href: "/crm/finanzas/movimientos", label: "Movimientos" },
  { href: "/crm/finanzas/cuentas", label: "Cuentas y deudas" },
  { href: "/crm/finanzas/cobros", label: "Cobros" },
  { href: "/crm/finanzas/ajustes", label: "Ajustes" },
];

export default function FinanzasLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SectionTabs label="Herramientas de finanzas" tabs={tabs} />
      {children}
    </>
  );
}
