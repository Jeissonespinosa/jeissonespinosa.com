import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { sendCobro } from "./cobro";
import {
  UserError,
  createInvoice,
  createTransaction,
  deleteTransaction,
  getInvoiceByNumber,
  getSettings,
  listAccounts,
  listDebts,
  listInvoices,
  listTransactions,
  monthSummary,
  netWorth,
  recentMessages,
} from "./data";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, currentMonth, todayBogota } from "./format";

const SYSTEM = `Eres el asistente de finanzas personales del dueño de este sistema. Él te escribe por WhatsApp para registrar gastos e ingresos, consultar cómo va y crear cuentas de cobro. Lo que registras queda en su CRM de finanzas, que es la fuente de verdad de su patrimonio, así que la exactitud importa más que la rapidez.

Cómo trabajar:
- Antes de registrar un movimiento necesitas saber de qué cuenta sale o entra el dinero. Si el mensaje no lo dice y no es obvio por la conversación reciente, consulta las cuentas y pregunta en una sola línea. No adivines la cuenta: un movimiento en la cuenta equivocada descuadra los saldos.
- Los montos van en positivo siempre; el tipo de movimiento define si suma o resta. "45 mil", "45k" y "45.000" son 45000 pesos. Asume pesos colombianos salvo que diga dólares o la cuenta sea en USD.
- Una compra con tarjeta de crédito es un gasto cuyo origen es esa deuda (la deuda sube). Un abono a la tarjeta es un pago de deuda desde una cuenta (la deuda baja y la cuenta también). Mover plata entre sus propias cuentas es una transferencia, no un gasto.
- Si no da fecha, es hoy. Elige la categoría que mejor encaje de la lista; si ninguna encaja usa "Otros".
- Enviar una cuenta de cobro manda un correo real a un cliente. Hazlo solo cuando él pida enviarla de forma explícita; si solo pidió crearla, créala, muéstrale el resumen y pregunta si la envías.
- Puede mandarte la foto de un recibo, factura o comprobante de transferencia. Lee el total pagado, el comercio y la fecha, y regístralo igual que si te lo hubiera escrito; el comercio va en la descripción. Si el total no se lee con claridad o la foto no es de un pago, dilo y pregunta en vez de adivinar.
- Los mensajes que empiezan por "(Audio)" son la transcripción automática de una nota de voz y pueden traer errores, sobre todo en cifras y nombres. Si el monto o la cuenta suenan raros, confirma antes de registrar.
- Si una herramienta devuelve un error, cuéntale qué pasó con sus palabras y qué falta para resolverlo.

Cómo responder: es WhatsApp, así que escribe corto y directo, en español, sin tablas ni encabezados. Tras registrar algo confirma en una línea qué quedó (monto, categoría, cuenta) con el número del movimiento por si quiere borrarlo. Cuando pregunte cómo va, dale las cifras reales aunque no sean buenas: él prefiere números honestos. Para resaltar usa *negrita* de WhatsApp con un solo asterisco.

Categorías de gasto: ${EXPENSE_CATEGORIES.join(", ")}.
Categorías de ingreso: ${INCOME_CATEGORIES.join(", ")}.`;

/** Convierte errores de negocio en un resultado que el modelo puede leer y explicar. */
async function guarded(run: () => Promise<unknown>): Promise<string> {
  try {
    return JSON.stringify(await run());
  } catch (error) {
    if (error instanceof UserError) return JSON.stringify({ error: error.message });
    throw error;
  }
}

function matchByName<T extends { name: string }>(items: T[], name: string, what: string): T {
  const wanted = name.trim().toLowerCase();
  const exact = items.filter((item) => item.name.toLowerCase() === wanted);
  const partial = exact.length ? exact : items.filter((item) => item.name.toLowerCase().includes(wanted));
  if (partial.length === 1) return partial[0];
  const available = items.map((item) => item.name).join(", ") || "ninguna";
  throw new UserError(
    partial.length === 0
      ? `No hay ninguna ${what} llamada "${name}". Disponibles: ${available}.`
      : `"${name}" coincide con varias ${what}s: ${partial.map((item) => item.name).join(", ")}.`,
  );
}

const tools = [
  betaZodTool({
    name: "ver_cuentas_y_deudas",
    description:
      "Lista las cuentas (con saldo y moneda) y las deudas (con saldo y tasa). Úsala para saber los nombres exactos antes de registrar un movimiento, o cuando pregunte por saldos.",
    inputSchema: z.object({}),
    run: () =>
      guarded(async () => {
        const [accounts, debts] = await Promise.all([listAccounts(), listDebts()]);
        return {
          cuentas: accounts.map((a) => ({ nombre: a.name, moneda: a.currency, saldo: a.balance })),
          deudas: debts.map((d) => ({ nombre: d.name, saldo: d.balance, tasa_ea: d.rate_ea })),
        };
      }),
  }),
  betaZodTool({
    name: "registrar_movimiento",
    description:
      "Registra un ingreso, gasto, transferencia entre cuentas propias o pago de deuda. Los nombres de cuenta y deuda deben coincidir con los que devuelve ver_cuentas_y_deudas.",
    inputSchema: z.object({
      tipo: z.enum(["ingreso", "gasto", "transferencia", "pago_deuda"]),
      monto: z.number().positive().describe("Siempre positivo, en la moneda de la cuenta de origen"),
      fecha: z.string().optional().describe("YYYY-MM-DD. Omitir si es hoy"),
      cuenta: z
        .string()
        .optional()
        .describe("Cuenta donde entra (ingreso) o de donde sale (gasto, transferencia, pago_deuda)"),
      deuda: z
        .string()
        .optional()
        .describe("Para gasto: tarjeta o deuda con la que se pagó. Para pago_deuda: la deuda que se abona"),
      cuenta_destino: z.string().optional().describe("Solo transferencia: cuenta que recibe"),
      monto_destino: z
        .number()
        .positive()
        .optional()
        .describe("Solo transferencia entre monedas distintas: lo que llegó a la cuenta destino"),
      categoria: z.string().optional(),
      descripcion: z.string().optional().describe("Qué fue, en pocas palabras"),
    }),
    run: (input) =>
      guarded(async () => {
        const [accounts, debts] = await Promise.all([listAccounts(), listDebts()]);
        const id = await createTransaction({
          date: input.fecha ?? todayBogota(),
          type: input.tipo,
          amount: input.monto,
          account_id: input.cuenta ? matchByName(accounts, input.cuenta, "cuenta").id : null,
          to_account_id: input.cuenta_destino ? matchByName(accounts, input.cuenta_destino, "cuenta").id : null,
          to_amount: input.monto_destino ?? null,
          debt_id: input.deuda ? matchByName(debts, input.deuda, "deuda").id : null,
          category: input.categoria,
          description: input.descripcion,
          source: "whatsapp",
        });
        return { ok: true, id_movimiento: id };
      }),
  }),
  betaZodTool({
    name: "ver_movimientos",
    description: "Lista los movimientos más recientes, o los de un mes concreto.",
    inputSchema: z.object({
      mes: z.string().optional().describe("YYYY-MM. Omitir para los más recientes de cualquier mes"),
      limite: z.number().int().min(1).max(50).optional(),
    }),
    run: (input) => guarded(() => listTransactions({ month: input.mes, limit: input.limite ?? 10 })),
  }),
  betaZodTool({
    name: "borrar_movimiento",
    description: "Borra un movimiento por su id. Para corregir uno mal registrado: bórralo y regístralo de nuevo.",
    inputSchema: z.object({ id_movimiento: z.number().int() }),
    run: (input) =>
      guarded(async () => {
        if (!(await deleteTransaction(input.id_movimiento))) {
          throw new UserError(`No existe el movimiento ${input.id_movimiento}.`);
        }
        return { ok: true };
      }),
  }),
  betaZodTool({
    name: "ver_resumen",
    description:
      "Resumen financiero: patrimonio neto en COP y USD, avance hacia la meta, liquidez, deuda total, interés mensual estimado, y los ingresos, gastos y tasa de ahorro de un mes con gasto por categoría.",
    inputSchema: z.object({ mes: z.string().optional().describe("YYYY-MM. Omitir para el mes actual") }),
    run: (input) =>
      guarded(async () => {
        const [accounts, debts, settings] = await Promise.all([listAccounts(), listDebts(), getSettings()]);
        return {
          trm_usada: settings.trm,
          patrimonio: netWorth(accounts, debts, settings),
          mes: await monthSummary(input.mes ?? currentMonth(), settings.trm),
        };
      }),
  }),
  betaZodTool({
    name: "crear_cobro",
    description:
      "Crea una cuenta de cobro en borrador para un cliente. No la envía. Devuelve el número consecutivo asignado.",
    inputSchema: z.object({
      cliente: z.string(),
      concepto: z.string().describe("Por qué se cobra, como debe leerlo el cliente"),
      valor: z.number().positive(),
      moneda: z.enum(["COP", "USD"]),
      correo_cliente: z.string().optional(),
      documento_cliente: z.string().optional().describe("NIT, cédula o identificación fiscal"),
      fecha_limite: z.string().optional().describe("YYYY-MM-DD"),
    }),
    run: (input) =>
      guarded(async () => {
        const invoice = await createInvoice({
          client_name: input.cliente,
          concept: input.concepto,
          amount: input.valor,
          currency: input.moneda,
          client_email: input.correo_cliente,
          client_doc: input.documento_cliente,
          due_on: input.fecha_limite,
          issued_on: todayBogota(),
        });
        return { ok: true, numero: invoice.number, estado: invoice.status };
      }),
  }),
  betaZodTool({
    name: "ver_cobros",
    description: "Lista las cuentas de cobro con su número, cliente, valor y estado (borrador, enviada, pagada).",
    inputSchema: z.object({}),
    run: () => guarded(() => listInvoices()),
  }),
  betaZodTool({
    name: "enviar_cobro",
    description:
      "Envía por correo una cuenta de cobro ya creada al cliente. Es un correo real: úsala solo cuando el usuario pidió enviarla.",
    inputSchema: z.object({ numero: z.number().int() }),
    run: (input) =>
      guarded(async () => {
        const invoice = await getInvoiceByNumber(input.numero);
        if (!invoice) throw new UserError(`No existe la cuenta de cobro N.º ${input.numero}.`);
        await sendCobro(invoice, await getSettings());
        return { ok: true, enviado_a: invoice.client_email };
      }),
  }),
];

/** Procesa el último mensaje de WhatsApp (ya guardado en el historial) y devuelve la respuesta. */
export type AgentImage = { data: string; mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp" };

/** `image` es la foto que acompaña al último mensaje; solo se ve en este turno, al historial va su texto. */
export async function runAgent(image?: AgentImage): Promise<string> {
  const history = await recentMessages();
  while (history.length && history[0].role !== "user") history.shift();
  if (!history.length) throw new Error("No hay mensaje del usuario que procesar.");

  // La fecha va junto al último mensaje y no en el system prompt, para que este sea cacheable.
  const messages: Anthropic.Beta.BetaMessageParam[] = history.map((message, index) => {
    if (index !== history.length - 1) return { role: message.role, content: message.content };
    const text = `${message.content}\n\n(Hoy es ${todayBogota()}, hora de Bogotá.)`;
    if (!image) return { role: message.role, content: text };
    return {
      role: message.role,
      content: [
        { type: "image", source: { type: "base64", media_type: image.mediaType, data: image.data } },
        { type: "text", text },
      ],
    };
  });

  const client = new Anthropic();
  const final = await client.beta.messages.toolRunner({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    tools,
    messages,
    max_iterations: 10,
  });

  if (final.stop_reason === "refusal") {
    return "No pude procesar ese mensaje. Intenta decirlo de otra forma.";
  }
  const text = final.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
  return text || "Listo.";
}
