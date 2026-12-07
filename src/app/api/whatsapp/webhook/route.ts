import { timingSafeEqual } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { runAgent, type AgentImage } from "@/lib/crm/agent";
import { saveAssistantMessage, saveIncomingMessage, updateIncomingMessage } from "@/lib/crm/data";
import {
  fetchMedia,
  isOwner,
  parseEvolutionWebhook,
  replyNumber,
  sendWhatsApp,
  transcribe,
  type IncomingMessage,
} from "@/lib/crm/whatsapp";

export const maxDuration = 120;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;

function authorized(request: NextRequest): boolean {
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET;
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!secret) return false;
  const expected = Buffer.from(secret);
  const received = Buffer.from(token);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/** Error cuyo mensaje se le envía tal cual al dueño. */
class Unreadable extends Error {}

/** Baja la foto o transcribe el audio del mensaje. Devuelve la imagen para el agente, si la hay. */
async function prepare(message: IncomingMessage): Promise<AgentImage | undefined> {
  if (!message.media) return undefined;
  const media = await fetchMedia(message.id);

  if (message.media === "image") {
    const mediaType = IMAGE_TYPES.find((type) => type === media.mimetype);
    if (!mediaType) throw new Unreadable("No pude abrir esa imagen. Envíala como foto normal (JPG o PNG).");
    return { data: media.base64, mediaType };
  }

  const transcript = await transcribe(media.base64, media.mimetype);
  if (transcript === null) {
    throw new Unreadable("Todavía no puedo escuchar audios: falta configurar la transcripción. Escríbemelo por ahora.");
  }
  if (!transcript) throw new Unreadable("No entendí el audio. ¿Me lo repites o me lo escribes?");
  await updateIncomingMessage(message.id, `(Audio) ${transcript}`);
  return undefined;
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

  if (!message.text && !message.media) {
    after(() => sendWhatsApp(to, "Leo texto, fotos de recibos y notas de voz. Ese tipo de mensaje no lo puedo abrir."));
    return Response.json({ ok: true });
  }

  // Lo que queda en el historial: el texto, o una marca de la foto o el audio (el audio se cambia por su transcripción).
  const content =
    message.media === "image"
      ? `[Foto adjunta]${message.text ? ` ${message.text}` : ""}`
      : message.media === "audio"
        ? "(Audio)"
        : (message.text ?? "");

  // Evolution reintenta los webhooks: si el mensaje ya se guardó, no se procesa dos veces.
  if (!(await saveIncomingMessage(message.id, content))) {
    return Response.json({ ok: true, duplicate: true });
  }

  // Se responde 200 de inmediato y el agente trabaja después, para que Evolution no reintente por timeout.
  after(async () => {
    let reply: string;
    try {
      reply = await runAgent(await prepare(message));
    } catch (error) {
      if (error instanceof Unreadable) {
        reply = error.message;
      } else {
        console.error("[whatsapp] el agente falló", error);
        reply = "Tuve un problema procesando eso y no registré nada. Intenta de nuevo en un momento.";
      }
    }
    await saveAssistantMessage(reply);
    await sendWhatsApp(to, reply);
  });

  return Response.json({ ok: true });
}
