import type { Metadata } from "next";
import { PageTitle } from "@/components/crm/ui";

export const metadata: Metadata = { title: "LinkedIn" };

export default function Page() {
  return (
    <>
      <PageTitle title="LinkedIn" />
      <p className="crm-card text-muted text-sm">Aún no hay herramientas en esta categoría.</p>
    </>
  );
}
