import "server-only";

export type IncomingMessage = {
  id: string;
  /** Número del remitente, solo dígitos (ej. 573001234567). */
  number: string;
  /** True cuando `number` es un identificador @lid y no un teléfono. */
  lid: boolean;
  text: string | null;
  /** Foto o nota de voz adjunta; el contenido se baja aparte con fetchMedia. */
  media: "image" | "audio" | null;
  kind: string;
};

function evolution(): { baseUrl: string; instance: string; apiKey: string } {
  const baseUrl = process.env.EVOLUTION_API_URL?.replace(/\/+$/, "");
  const instance = process.env.EVOLUTION_INSTANCE;
  const apiKey = process.env.EVOLUTION_API_KEY;
  if (!baseUrl || !instance || !apiKey) {
    throw new Error("Faltan EVOLUTION_API_URL, EVOLUTION_INSTANCE o EVOLUTION_API_KEY.");
  }
  return { baseUrl, instance: encodeURIComponent(instance), apiKey };
}

/** Baja de Evolution el archivo de un mensaje con foto o audio. */
export async function fetchMedia(messageId: string): Promise<{ base64: string; mimetype: string }> {
  const { baseUrl, instance, apiKey } = evolution();
  const response = await fetch(`${baseUrl}/chat/getBase64FromMediaMessage/${instance}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: apiKey },
    body: JSON.stringify({ message: { key: { id: messageId } }, convertToMp4: false }),
  });
  if (!response.ok) {
    throw new Error(`Evolution API respondió ${response.status} al bajar el archivo: ${(await response.text()).slice(0, 300)}`);
  }
  const body = (await response.json()) as { base64?: string; mimetype?: string };
  if (!body.base64) throw new Error("Evolution API no devolvió el archivo.");
  return { base64: body.base64, mimetype: (body.mimetype ?? "").split(";")[0].trim() };
}

/**
 * Transcribe una nota de voz con un servicio compatible con la API de OpenAI (por defecto Groq, Whisper).
 * Devuelve null si no hay TRANSCRIBE_API_KEY configurada.
 */
export async function transcribe(base64: string, mimetype: string): Promise<string | null> {
  const apiKey = process.env.TRANSCRIBE_API_KEY;
  if (!apiKey) return null;
  const url = process.env.TRANSCRIBE_API_URL || "https://api.groq.com/openai/v1/audio/transcriptions";
  const form = new FormData();
  form.set("file", new Blob([Buffer.from(base64, "base64")], { type: mimetype || "audio/ogg" }), "audio.ogg");
  form.set("model", process.env.TRANSCRIBE_MODEL || "whisper-large-v3-turbo");
  form.set("language", "es");
  const response = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${apiKey}` }, body: form });
  if (!response.ok) {
    throw new Error(`La transcripción respondió ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
  const body = (await response.json()) as { text?: string };
  return body.text?.trim() || "";
}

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
      imageMessage?: { caption?: string };
      audioMessage?: object;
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
  const text =
    message?.conversation ?? message?.extendedTextMessage?.text ?? message?.imageMessage?.caption ?? null;
  return {
    media: message?.imageMessage ? "image" : message?.audioMessage ? "audio" : null,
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
  const { baseUrl, instance, apiKey } = evolution();
  const response = await fetch(`${baseUrl}/message/sendText/${instance}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: apiKey },
    body: JSON.stringify({ number, text }),
  });
  if (!response.ok) {
    throw new Error(`Evolution API respondió ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
}
