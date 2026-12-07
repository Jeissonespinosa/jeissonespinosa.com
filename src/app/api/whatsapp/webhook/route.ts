import { timingSafeEqual } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { runAgent } from "@/lib/crm/agent";
import { saveAssistantMessage, saveIncomingMessage } from "@/lib/crm/data";
import { isOwner, parseEvolutionWebhook, replyNumber, sendWhatsApp } from "@/lib/crm/whatsapp";

export const maxDuration = 120;

function authorized(request: NextRequest): boolean {
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET;
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!secret) return false;
  const expected = Buffer.from(secret);
  const received = Buffer.from(token);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/**
 * Webhook de Evolution API (evento MESSAGES_UPSERT).
 * URL a configurar en la instancia: https://<dominio>/api/whatsapp/webhook?token=<WHATSAPP_WEBHOOK_SECRET>
 */
export async function POST(request: NextRequest) {
  if (!authorized(request)) return new Response("No autorizado", { status: 401 });

  const message = parseEvolutionWebhook(await request.json().catch(() => null));
  // Solo se atiende al dueño: cualquier otro número se ignora sin responder.
  if (!message) return Response.json({ ok: true, ignored: true });
  if (!isOwner(message.number)) {
    // Deja rastro del remitente para poder autorizarlo si es el dueño escribiendo desde un @lid.
    console.warn(`[whatsapp] remitente no autorizado: ${message.number}${message.lid ? " (lid)" : ""}`);
    return Response.json({ ok: true, ignored: true });
  }
  const to = replyNumber(message);

  if (!message.text) {
    after(() => sendWhatsApp(to, "Por ahora solo leo mensajes de texto. Escríbeme el gasto o ingreso."));
    return Response.json({ ok: true });
  }

  // Evolution reintenta los webhooks: si el mensaje ya se guardó, no se procesa dos veces.
  if (!(await saveIncomingMessage(message.id, message.text))) {
    return Response.json({ ok: true, duplicate: true });
  }

  // Se responde 200 de inmediato y el agente trabaja después, para que Evolution no reintente por timeout.
  after(async () => {
    let reply: string;
    try {
      reply = await runAgent();
    } catch (error) {
      console.error("[whatsapp] el agente falló", error);
      reply = "Tuve un problema procesando eso y no registré nada. Intenta de nuevo en un momento.";
    }
    await saveAssistantMessage(reply);
    await sendWhatsApp(to, reply);
  });

  return Response.json({ ok: true });
}
