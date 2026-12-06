import type { Metadata } from "next";
import type { ReactNode } from "react";
import SectionTabs from "@/components/crm/SectionTabs";

export const metadata: Metadata = { title: { default: "Clients", template: "%s · Clients" } };

const tabs = [{ href: "/crm/clients/leads", label: "LinkedIn leads" }];

export default function ClientsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SectionTabs label="Client acquisition tools" tabs={tabs} />
      {children}
    </>
  );
}
