import type { ReactNode } from "react";
import { logoutAction } from "@/app/crm/actions";
import CrmNav from "@/components/crm/CrmNav";
import { requireSession } from "@/lib/crm/auth";

export default async function CrmAppLayout({ children }: { children: ReactNode }) {
  await requireSession();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 print:hidden">
        <span className="font-display text-xl font-semibold tracking-tight">Finanzas</span>
        <form action={logoutAction} className="order-2 sm:order-3">
          <button type="submit" className="crm-btn crm-btn-quiet">
            Salir
          </button>
        </form>
        <div className="order-3 w-full sm:order-2 sm:w-auto">
          <CrmNav />
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
