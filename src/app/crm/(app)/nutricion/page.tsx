import type { Metadata } from "next";
import { PageTitle } from "@/components/crm/ui";

export const metadata: Metadata = { title: "Nutrition" };

export default function Page() {
  return (
    <>
      <PageTitle title="Nutrition" />
      <p className="crm-card text-muted text-sm">There are no tools in this category yet.</p>
    </>
  );
}
