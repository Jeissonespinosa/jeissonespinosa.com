import "server-only";
import { Resend } from "resend";
import { UserError, markInvoiceSent, type Invoice, type Settings } from "./data";
import { formatDate, money } from "./format";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function multiline(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br>");
}

/** Cuenta de cobro en HTML con estilos en línea: sirve igual para el correo y para imprimir a PDF. */
export function renderCobroHtml(invoice: Invoice, settings: Settings): string {
  const muted = "color:#6b6b66;font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin:0 0 4px";
  const place = [settings.issuer_city, formatDate(invoice.issued_on, "long")].filter(Boolean).join(", ");
  const contact = [settings.issuer_phone, settings.issuer_email].filter(Boolean).join(" · ");

  return `
<div style="max-width:640px;margin:0 auto;padding:40px;background:#ffffff;color:#141414;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55">
  <table role="presentation" width="100%" style="border-collapse:collapse;margin-bottom:36px">
    <tr>
      <td style="font-size:22px;font-weight:700;letter-spacing:-.01em">Cuenta de cobro</td>
      <td style="text-align:right;font-size:22px;font-weight:700">N.º ${String(invoice.number).padStart(3, "0")}</td>
    </tr>
    <tr><td colspan="2" style="color:#6b6b66;padding-top:4px">${escapeHtml(place)}</td></tr>
  </table>

  <p style="${muted}">Cliente</p>
  <p style="margin:0;font-weight:700">${escapeHtml(invoice.client_name)}</p>
  ${invoice.client_doc ? `<p style="margin:0">${escapeHtml(invoice.client_doc)}</p>` : ""}

  <p style="${muted};margin-top:28px">Debe a</p>
  <p style="margin:0;font-weight:700">${escapeHtml(settings.issuer_name || "—")}</p>
  ${settings.issuer_doc ? `<p style="margin:0">${escapeHtml(settings.issuer_doc)}</p>` : ""}

  <table role="presentation" width="100%" style="border-collapse:collapse;margin:32px 0;border-top:2px solid #141414;border-bottom:2px solid #141414">
    <tr>
      <td style="padding:18px 16px 18px 0;vertical-align:top">
        <p style="${muted}">Por concepto de</p>
        <p style="margin:0">${multiline(invoice.concept)}</p>
      </td>
      <td style="padding:18px 0;vertical-align:top;text-align:right;white-space:nowrap">
        <p style="${muted}">La suma de</p>
        <p style="margin:0;font-size:24px;font-weight:700">${escapeHtml(money(invoice.amount, invoice.currency))}</p>
      </td>
    </tr>
  </table>

  ${invoice.due_on ? `<p style="margin:0 0 20px"><strong>Fecha límite de pago:</strong> ${escapeHtml(formatDate(invoice.due_on, "long"))}</p>` : ""}

  ${settings.issuer_payment ? `<p style="${muted}">Datos para el pago</p><p style="margin:0 0 28px">${multiline(settings.issuer_payment)}</p>` : ""}

  <p style="margin:48px 0 0;padding-top:12px;border-top:1px solid #141414;display:inline-block;min-width:240px">
    <strong>${escapeHtml(settings.issuer_name || "")}</strong>${settings.issuer_doc ? `<br>${escapeHtml(settings.issuer_doc)}` : ""}${contact ? `<br><span style="color:#6b6b66">${escapeHtml(contact)}</span>` : ""}
  </p>
</div>`;
}

/** Envía la cuenta de cobro al correo del cliente y la marca como enviada. */
export async function sendCobro(invoice: Invoice, settings: Settings): Promise<void> {
  if (!invoice.client_email) throw new UserError("Este cobro no tiene correo del cliente.");
  if (!settings.issuer_name) {
    throw new UserError("Completa tus datos de emisor en Ajustes antes de enviar cobros.");
  }
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.COBROS_FROM_EMAIL;
  if (!apiKey || !from) {
    throw new UserError("El envío de correo no está configurado (faltan RESEND_API_KEY y COBROS_FROM_EMAIL).");
  }

  const number = String(invoice.number).padStart(3, "0");
  const { error } = await new Resend(apiKey).emails.send({
    from: `${settings.issuer_name} <${from}>`,
    to: invoice.client_email,
    replyTo: settings.issuer_email || undefined,
    subject: `Cuenta de cobro N.º ${number} — ${settings.issuer_name}`,
    html: `<div style="background:#f2f0eb;padding:24px 12px">${renderCobroHtml(invoice, settings)}</div>`,
  });
  if (error) throw new UserError(`El proveedor de correo rechazó el envío: ${error.message}`);
  await markInvoiceSent(invoice.id);
}
