import type { Metadata } from "next";
import type { ReactNode } from "react";
import SectionTabs from "@/components/crm/SectionTabs";

export const metadata: Metadata = { title: { default: "Work", template: "%s · Work" } };

const tabs = [
  { href: "/crm/work/jobs", label: "Jobs" },
  { href: "/crm/work/resumes", label: "Resumes" },
];

export default function WorkLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SectionTabs label="Job search tools" tabs={tabs} />
      {children}
    </>
  );
}
