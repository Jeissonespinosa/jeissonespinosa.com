export type Currency = "COP" | "USD";

const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

/** Monto en dólares con espacio tras el signo: "$ 140.82". */
export function usdAmount(amount: number): string {
  return usd.format(amount).replace("$", "$ ");
}

export function money(amount: number, currency: Currency = "COP"): string {
  return currency === "USD" ? `US${usdAmount(amount)}` : cop.format(amount);
}

export function percent(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits).replace(".", ",")}%`;
}

/** Fecha de hoy en Bogotá, YYYY-MM-DD. */
export function todayBogota(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
}

export function currentMonth(): string {
  return todayBogota().slice(0, 7);
}

// La fecha larga solo se usa en la cuenta de cobro, que es un documento en español.
const longDate = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const shortDate = new Intl.DateTimeFormat("en-US", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});
const monthName = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(iso: string, style: "long" | "short" = "short"): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return (style === "long" ? longDate : shortDate).format(date);
}

export function formatMonth(month: string): string {
  return monthName.format(new Date(`${month}-01T00:00:00Z`));
}

/**
 * Interpreta un monto escrito a la colombiana: "45.000", "1.250.000,50", "45000", "12,5".
 * Devuelve null si no es un número positivo.
 */
export function parseAmount(raw: string): number | null {
  let text = raw.replace(/[\s$]/g, "").replace(/^(cop|usd)/i, "");
  if (!text) return null;
  if (text.includes(",")) {
    text = text.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, "");
  }
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
}

export const EXPENSE_CATEGORIES = [
  "Alimentación",
  "Arriendo",
  "Servicios",
  "Transporte",
  "Familia",
  "Suscripciones",
  "Herramientas e IA",
  "Educación",
  "Trading",
  "Salud",
  "Ocio",
  "Intereses",
  "Impuestos",
  "Otros",
] as const;

export const INCOME_CATEGORIES = ["Cliente fijo", "Freelance", "Trading", "Otros ingresos"] as const;

/**
 * Etiquetas en inglés para mostrar en el CRM. En la base (y en el agente de WhatsApp)
 * la categoría sigue siendo el valor en español.
 */
const CATEGORY_LABELS: Record<string, string> = {
  Alimentación: "Food",
  Arriendo: "Rent",
  Servicios: "Utilities",
  Transporte: "Transport",
  Familia: "Family",
  Suscripciones: "Subscriptions",
  "Herramientas e IA": "Tools & AI",
  Educación: "Education",
  Trading: "Trading",
  Salud: "Health",
  Ocio: "Leisure",
  Intereses: "Interest",
  Impuestos: "Taxes",
  Otros: "Other",
  "Cliente fijo": "Retainer client",
  Freelance: "Freelance",
  "Otros ingresos": "Other income",
  "Sin categoría": "Uncategorized",
};

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}
