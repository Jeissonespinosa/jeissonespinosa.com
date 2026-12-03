import type { Metadata } from "next";
import { refreshTrmAction, saveSettingsAction } from "@/app/crm/actions";
import { ErrorNotice, PageTitle, SectionTitle, firstParam, type PageSearchParams } from "@/components/crm/ui";
import { requireSession } from "@/lib/crm/auth";
import { getSettings } from "@/lib/crm/data";

export const metadata: Metadata = { title: "Ajustes" };

export default async function AjustesPage({ searchParams }: { searchParams: PageSearchParams }) {
  await requireSession();
  const [settings, params] = await Promise.all([getSettings(), searchParams]);

  return (
    <>
      <PageTitle title="Ajustes" />
      <ErrorNotice message={firstParam(params.e)} />

      <form id="settings" action={saveSettingsAction} className="space-y-10">
        <section>
          <SectionTitle>Meta y tasa de cambio</SectionTitle>
          <div className="crm-card grid gap-4 sm:grid-cols-3 sm:items-end">
            <div>
              <label htmlFor="set-goal" className="crm-label">
                Meta de patrimonio (USD)
              </label>
              <input
                id="set-goal"
                name="goal_usd"
                className="crm-input"
                inputMode="numeric"
                defaultValue={settings.goal_usd}
                required
              />
            </div>
            <div>
              <label htmlFor="set-trm" className="crm-label">
                TRM (pesos por dólar)
              </label>
              <input
                id="set-trm"
                name="trm"
                className="crm-input"
                inputMode="decimal"
                defaultValue={settings.trm}
                required
              />
            </div>
            {/* Botón de otro formulario: trae la TRM oficial sin guardar el resto. */}
            <button type="submit" form="refresh-trm" className="crm-btn crm-btn-quiet min-h-11">
              Traer TRM oficial de hoy
            </button>
          </div>
        </section>

        <section>
          <SectionTitle>Tus datos en las cuentas de cobro</SectionTitle>
          <div className="crm-card grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="crm-label">
                Nombre completo
              </label>
              <input id="set-name" name="issuer_name" className="crm-input" defaultValue={settings.issuer_name} />
            </div>
            <div>
              <label htmlFor="set-doc" className="crm-label">
                Identificación (como debe aparecer)
              </label>
              <input
                id="set-doc"
                name="issuer_doc"
                className="crm-input"
                placeholder="C.C. 0.000.000.000"
                defaultValue={settings.issuer_doc}
              />
            </div>
            <div>
              <label htmlFor="set-city" className="crm-label">
                Ciudad
              </label>
              <input id="set-city" name="issuer_city" className="crm-input" defaultValue={settings.issuer_city} />
            </div>
            <div>
              <label htmlFor="set-phone" className="crm-label">
                Teléfono
              </label>
              <input id="set-phone" name="issuer_phone" className="crm-input" defaultValue={settings.issuer_phone} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="set-email" className="crm-label">
                Correo (el cliente responde aquí)
              </label>
              <input
                id="set-email"
                name="issuer_email"
                type="email"
                className="crm-input"
                defaultValue={settings.issuer_email}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="set-payment" className="crm-label">
                Datos para el pago (banco, tipo y número de cuenta)
              </label>
              <textarea
                id="set-payment"
                name="issuer_payment"
                rows={3}
                className="crm-input"
                defaultValue={settings.issuer_payment}
              />
            </div>
          </div>
        </section>

        <button type="submit" className="crm-btn">
          Guardar ajustes
        </button>
      </form>

      <form id="refresh-trm" action={refreshTrmAction} />
    </>
  );
}
