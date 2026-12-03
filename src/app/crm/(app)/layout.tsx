import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { logoutAction } from "@/app/crm/actions";
import CrmSidebar from "@/components/crm/CrmSidebar";
import { SIDEBAR_COOKIE } from "@/components/crm/sidebar-cookie";
import { requireSession } from "@/lib/crm/auth";

export default async function CrmAppLayout({ children }: { children: ReactNode }) {
  await requireSession();
  // El estado del menú viaja en una cookie para que la página no "salte" al cargar.
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "1";

  return (
    <div className="lg:flex">
      <CrmSidebar initialCollapsed={collapsed} logoutAction={logoutAction} />
      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6 lg:px-10 lg:pt-10">{children}</div>
      </main>
    </div>
  );
}
