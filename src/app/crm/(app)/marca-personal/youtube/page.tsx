import type { Metadata } from "next";
import { PageTitle } from "@/components/crm/ui";

export const metadata: Metadata = { title: "YouTube" };

export default function Page() {
  return (
    <>
      <PageTitle title="YouTube" />
      <p className="crm-card text-muted text-sm">Aún no hay herramientas para esta red.</p>
    </>
  );
}
