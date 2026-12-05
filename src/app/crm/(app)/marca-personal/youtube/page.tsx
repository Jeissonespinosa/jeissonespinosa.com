import type { Metadata } from "next";
import { PageTitle } from "@/components/crm/ui";

export const metadata: Metadata = { title: "YouTube" };

export default function Page() {
  return (
    <>
      <PageTitle title="YouTube" />
      <p className="crm-card text-muted text-sm">There are no tools for this network yet.</p>
    </>
  );
}
