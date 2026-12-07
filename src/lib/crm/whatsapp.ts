import "server-only";

export type IncomingMessage = {
  id: string;
  /** Número del remitente, solo dígitos (ej. 573001234567). */
  number: string;
  /** True cuando `number` es un identificador @lid y no un teléfono. */
  lid: boolean;
  text: string | null;
  kind: string;
};

type EvolutionPayload = {
  event?: string;
  data?: {
    key?: {
      id?: string;
      fromMe?: boolean;
      remoteJid?: string;
      remoteJidAlt?: string;
      senderPn?: string;
    };
    messageType?: string;
    message?: {
      conversation?: string;
      extendedTextMessage?: { text?: string };
    };
  };
};

function digits(value: string): string {
  return value.split("@")[0].split(":")[0].replace(/\D/g, "");
}

/**
 * Extrae el mensaje de un webhook `messages.upsert` de Evolution API.
 * Devuelve null para todo lo que no sea un mensaje directo entrante (grupos, estados, mensajes propios).
 */
export function parseEvolutionWebhook(body: unknown): IncomingMessage | null {
  const payload = body as EvolutionPayload;
  const event = (payload.event ?? "").toLowerCase().replace(/_/g, ".");
  const key = payload.data?.key;
  if (event !== "messages.upsert" || !key?.id || key.fromMe) return null;

  // Con identificadores @lid el número real llega en remoteJidAlt o senderPn.
  // Si no llega, se usa el propio @lid: es estable por contacto y puede ir en WHATSAPP_OWNER_NUMBER.
  const jid =
    [key.remoteJidAlt, key.senderPn, key.remoteJid].find((j) => j?.endsWith("@s.whatsapp.net")) ??
    (key.remoteJid?.endsWith("@lid") ? key.remoteJid : undefined);
  if (!jid) return null;

  const message = payload.data?.message;
  const text = message?.conversation ?? message?.extendedTextMessage?.text ?? null;
  return {
    id: key.id,
    number: digits(jid),
    lid: jid.endsWith("@lid"),
    text: text?.trim() || null,
    kind: payload.data?.messageType ?? "desconocido",
  };
}

/** Números del dueño separados por coma: primero su teléfono, luego su identificador @lid si WhatsApp lo usa. */
function owners(): string[] {
  return (process.env.WHATSAPP_OWNER_NUMBER ?? "").split(",").map(digits).filter(Boolean);
}

export function isOwner(number: string): boolean {
  return owners().includes(number);
}

/** A dónde responder: a un @lid no se le escribe, así que se usa el teléfono del dueño. */
export function replyNumber(message: IncomingMessage): string {
  return message.lid ? (owners()[0] ?? message.number) : message.number;
}

export async function sendWhatsApp(number: string, text: string): Promise<void> {
  const baseUrl = process.env.EVOLUTION_API_URL?.replace(/\/+$/, "");
  const instance = process.env.EVOLUTION_INSTANCE;
  const apiKey = process.env.EVOLUTION_API_KEY;
  if (!baseUrl || !instance || !apiKey) {
    throw new Error("Faltan EVOLUTION_API_URL, EVOLUTION_INSTANCE o EVOLUTION_API_KEY.");
  }
  const response = await fetch(`${baseUrl}/message/sendText/${encodeURIComponent(instance)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: apiKey },
    body: JSON.stringify({ number, text }),
  });
  if (!response.ok) {
    throw new Error(`Evolution API respondió ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
}
