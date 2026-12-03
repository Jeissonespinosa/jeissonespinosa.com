import type { Metadata } from "next";
import { PageTitle } from "@/components/crm/ui";

export const metadata: Metadata = { title: "Nutrición" };

export default function Page() {
  return (
    <>
      <PageTitle title="Nutrición" />
      <p className="crm-card text-muted text-sm">Aún no hay herramientas en esta categoría.</p>
    </>
  );
}
