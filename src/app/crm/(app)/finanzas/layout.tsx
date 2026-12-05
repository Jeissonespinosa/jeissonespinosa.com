import type { Metadata } from "next";
import type { ReactNode } from "react";
import SectionTabs from "@/components/crm/SectionTabs";

export const metadata: Metadata = { title: { default: "Finance", template: "%s · Finance" } };

const tabs = [
  { href: "/crm/finanzas", label: "Overview", exact: true },
  { href: "/crm/finanzas/movimientos", label: "Transactions" },
  { href: "/crm/finanzas/cuentas", label: "Accounts and debts" },
  { href: "/crm/finanzas/cobros", label: "Invoices" },
  { href: "/crm/finanzas/ajustes", label: "Settings" },
];

export default function FinanzasLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SectionTabs label="Finance tools" tabs={tabs} />
      {children}
    </>
  );
}
