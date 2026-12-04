import type { Metadata } from "next";
import type { ReactNode } from "react";
import SectionTabs from "@/components/crm/SectionTabs";

export const metadata: Metadata = { title: { default: "Marca personal", template: "%s · Marca personal" } };

const tabs = [
  { href: "/crm/marca-personal/linkedin", label: "LinkedIn" },
  { href: "/crm/marca-personal/youtube", label: "YouTube" },
];

export default function MarcaPersonalLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SectionTabs label="Redes de marca personal" tabs={tabs} />
      {children}
    </>
  );
}
