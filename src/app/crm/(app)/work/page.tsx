import { redirect } from "next/navigation";

/** Work opens on the job list. */
export default function WorkHome() {
  redirect("/crm/work/jobs");
}
