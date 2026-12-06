import { redirect } from "next/navigation";

/** Clients abre en la lista de prospectos. */
export default function ClientsHome() {
  redirect("/crm/clients/leads");
}
