import type { Metadata } from "next";
import type { ReactNode } from "react";
import SectionTabs from "@/components/crm/SectionTabs";

export const metadata: Metadata = { title: { default: "Personal brand", template: "%s · Personal brand" } };

const tabs = [
  { href: "/crm/marca-personal/linkedin", label: "LinkedIn" },
  { href: "/crm/marca-personal/youtube", label: "YouTube" },
];

export default function MarcaPersonalLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SectionTabs label="Personal brand networks" tabs={tabs} />
      {children}
    </>
  );
}
