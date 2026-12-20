import "server-only";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { locales, type Locale } from "@/lib/i18n";

/**
 * Blog: cada artículo es un archivo Markdown en `src/content/blog/<idioma>/<slug>.md`.
 * El nombre del archivo es la URL. `id` une un artículo con su traducción.
 *
 * Markdown soportado: `##` y `###`, párrafos, listas (`-` y `1.`), tablas, citas (`>`),
 * y en línea **negrita**, `código` y [enlaces](https://…).
 */

const DIR = path.join(process.cwd(), "src", "content", "blog");

export type Block =
  | { type: "h2" | "h3"; text: string; id: string }
  | { type: "p" | "quote"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] };

export type Post = {
  locale: Locale;
  slug: string;
  id: string;
  title: string;
  description: string;
  date: string;
  updated: string;
  tags: string[];
  minutes: number;
  blocks: Block[];
  faq: { question: string; answer: string }[];
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Quita la sintaxis en línea para usar el texto en metadatos y datos estructurados. */
export function plain(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const heading = line.match(/^(##|###)\s+(.+)$/);
    if (heading) {
      const text = heading[2].trim();
      blocks.push({ type: heading[1] === "##" ? "h2" : "h3", text, id: slugify(plain(text)) });
      i += 1;
      continue;
    }
    if (line.startsWith("|")) {
      const table: string[] = [];
      while (i < lines.length && lines[i].startsWith("|")) table.push(lines[i++]);
      const rows = table.filter((row) => !/^\|[\s:|-]+\|?$/.test(row.trim())).map(cells);
      blocks.push({ type: "table", head: rows[0] ?? [], rows: rows.slice(1) });
      continue;
    }
    const list = line.match(/^(-|\d+\.)\s+/);
    if (list) {
      const ordered = list[1] !== "-";
      const marker = ordered ? /^\d+\.\s+/ : /^-\s+/;
      const items: string[] = [];
      while (i < lines.length && marker.test(lines[i])) items.push(lines[i++].replace(marker, "").trim());
      blocks.push({ type: ordered ? "ol" : "ul", items });
      continue;
    }
    const quote = line.startsWith(">");
    const text: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{2,3}\s|\||-\s|\d+\.\s)/.test(lines[i]) &&
      lines[i].startsWith(">") === quote
    ) {
      text.push(lines[i++].replace(/^>\s?/, "").trim());
    }
    blocks.push({ type: quote ? "quote" : "p", text: text.join(" ") });
  }
  return blocks;
}

/** Las preguntas (`###`) bajo el título "FAQ" / "Preguntas frecuentes" alimentan los datos estructurados. */
function parseFaq(blocks: Block[]): Post["faq"] {
  const start = blocks.findIndex((b) => b.type === "h2" && /^(faq|preguntas frecuentes)/i.test(b.text));
  if (start === -1) return [];
  const faq: Post["faq"] = [];
  for (const block of blocks.slice(start + 1)) {
    if (block.type === "h2") break;
    if (block.type === "h3") faq.push({ question: plain(block.text), answer: "" });
    else if (faq.length > 0) {
      const text = block.type === "p" || block.type === "quote" ? block.text : "items" in block ? block.items.join(" ") : "";
      const last = faq[faq.length - 1];
      last.answer = `${last.answer} ${plain(text)}`.trim();
    }
  }
  return faq.filter((item) => item.answer);
}

function parsePost(locale: Locale, file: string): Post {
  const raw = readFileSync(path.join(DIR, locale, file), "utf8");
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error(`Blog: ${locale}/${file} has no front matter.`);
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const index = line.indexOf(":");
    if (index > 0) meta[line.slice(0, index).trim()] = line.slice(index + 1).trim();
  }
  for (const key of ["id", "title", "description", "date"]) {
    if (!meta[key]) throw new Error(`Blog: ${locale}/${file} is missing "${key}" in its front matter.`);
  }
  const blocks = parseBlocks(match[2]);
  const words = match[2].split(/\s+/).filter(Boolean).length;
  return {
    locale,
    slug: file.replace(/\.md$/, ""),
    id: meta.id,
    title: meta.title,
    description: meta.description,
    date: meta.date,
    updated: meta.updated || meta.date,
    tags: (meta.tags ?? "").split(",").map((tag) => tag.trim()).filter(Boolean),
    minutes: Math.max(1, Math.round(words / 220)),
    blocks,
    faq: parseFaq(blocks),
  };
}

let cache: Post[] | null = null;

function allPosts(): Post[] {
  cache ??= locales.flatMap((locale) => {
    let files: string[] = [];
    try {
      files = readdirSync(path.join(DIR, locale)).filter((file) => file.endsWith(".md"));
    } catch {
      // Un idioma sin carpeta simplemente no tiene artículos.
    }
    return files.map((file) => parsePost(locale, file));
  });
  return cache;
}

/** Artículos de un idioma, del más reciente al más antiguo. */
export function listPosts(locale: Locale): Post[] {
  return allPosts()
    .filter((post) => post.locale === locale)
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function getPost(locale: Locale, slug: string): Post | null {
  return allPosts().find((post) => post.locale === locale && post.slug === slug) ?? null;
}

/** El mismo artículo en otro idioma, si está traducido. */
export function getTranslation(post: Post, locale: Locale): Post | null {
  return allPosts().find((other) => other.locale === locale && other.id === post.id) ?? null;
}

export function postPath(post: Pick<Post, "locale" | "slug">): string {
  return `/${post.locale}/blog/${post.slug}`;
}

export function formatDate(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
