import { redirect } from "next/navigation";

/** El panel abre en Finanzas, la primera categoría. */
export default function CrmHome() {
  redirect("/crm/finanzas");
}
