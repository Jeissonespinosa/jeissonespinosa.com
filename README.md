# jeissonespinosa.com

Un solo proyecto de **Next.js 16 + React 19 + Tailwind v4** con dos partes:

1. **Sitio público**: portfolio de una página y blog, en inglés (por defecto) y español.
2. **Panel privado** en `/crm`: finanzas, ofertas de trabajo y hojas de vida.

En producción: <https://www.jeissonespinosa.com> (Vercel, proyecto `jeissonespinosa-com`).

## Comandos

```bash
npm install         # instalar dependencias
npm run dev         # desarrollo en http://localhost:3000
npm run build       # build de producción
npm run lint        # lint
npm run db:migrate  # aplica db/schema.sql a la base de datos de .env.local
npm run crm:hash -- "contraseña"   # genera CRM_PASSWORD_HASH
```

El sitio público corre sin variables de entorno. El panel `/crm` sí las necesita (ver más abajo).

## Sitio público

### Idiomas

- `/en` → inglés, `/es` → español.
- `/` y cualquier ruta sin idioma redirigen a `/en`. La lógica está en `src/proxy.ts`.
- El botón **EN / ES** cambia de idioma; en un artículo del blog lleva a su traducción.

### Editar el contenido del portfolio

Todo el texto, enlaces, servicios, proyectos y experiencia están en un solo archivo:

```
src/content/site.ts
```

- `common`: datos que no dependen del idioma (nombre, email, redes).
- `es` y `en`: los textos de cada idioma. Los dos cumplen la interfaz `Content`, así que TypeScript avisa si falta algo en uno.
- Las capturas de los proyectos están en `public/projects/`.

### Blog

Cada artículo es un archivo Markdown; el nombre del archivo es la URL:

```
src/content/blog/en/<slug>.md   →  /en/blog/<slug>
src/content/blog/es/<slug>.md   →  /es/blog/<slug>
```

Encabezado obligatorio de cada archivo (cada valor en una sola línea):

```
---
id: whatsapp-ai-agent          # el mismo en ambos idiomas: une un artículo con su traducción
title: Título del artículo
description: Resumen de una o dos frases (se usa como meta descripción)
date: 2026-12-20
updated: 2027-01-15            # opcional
tags: WhatsApp, agentes de IA
---
```

Markdown soportado: `##` y `###`, párrafos, listas (`-` y `1.`), tablas, citas (`>`), **negrita**, `código` y [enlaces](https://example.com). No hay imágenes ni listas anidadas.

Si el artículo termina con una sección `## FAQ` (o `## Preguntas frecuentes`) con preguntas en `###`, esas preguntas se publican también como datos estructurados para Google.

Para publicar un artículo nuevo basta con agregar el archivo y hacer deploy: el índice, el sitemap y la imagen para redes se generan solos.

### SEO

- `src/app/sitemap.ts` → `/sitemap.xml` con inicio, blog y artículos, y sus versiones por idioma.
- `src/app/robots.ts` → `/robots.txt`; bloquea `/crm` y `/api/`.
- Imágenes para redes generadas en `opengraph-image.tsx` (inicio y cada artículo), con el diseño de `src/lib/og.tsx`.
- Datos estructurados (schema.org): `Person` y `WebSite` en el inicio; `BlogPosting`, `BreadcrumbList` y `FAQPage` en los artículos.
- `canonical` y `hreflang` en todas las páginas.

Pendiente fuera del código: registrar el sitio en Google Search Console y enviar `https://www.jeissonespinosa.com/sitemap.xml`.

### Animaciones

GSAP / ScrollTrigger y scroll suave con Lenis. Referencia visual: [nikolaradeski.com](https://nikolaradeski.com/).

- Preloader con contador (solo en el inicio; el blog carga directo).
- Entrada del hero línea por línea, parallax y resplandor que sigue al mouse.
- Revelado de elementos al entrar en pantalla (`data-reveal`).
- Letras que se alejan del cursor en el texto corrido (`TextRepel`); se desactiva con `data-no-repel`, como en el blog.
- Cursor personalizado, botones magnéticos, marquesina y navegación flotante inferior.

Todo respeta `prefers-reduced-motion`.

## Panel privado (`/crm`)

Acceso con usuario y contraseña. La interfaz está en inglés. Categorías:

| Categoría | Qué hace |
|---|---|
| **Finance** | Cuentas, movimientos, deudas, meta de ahorro y cuentas de cobro (PDF y envío por correo). Un asistente de WhatsApp registra movimientos a partir de mensajes, fotos de recibos y notas de voz. |
| **Work** | Ofertas de trabajo leídas de LinkedIn (Apify), calificadas con Claude. Hojas de vida ajustadas a cada vacante, con carta de presentación y PDF. |
| **Nutrition**, **Personal brand** | Reservadas; aún sin herramientas. |

### Work: cómo llegan las ofertas

1. En `Work → Jobs` se guardan búsquedas de LinkedIn (palabras clave, ubicación, solo remoto).
2. **Scan now** las lee con Apify (hasta 25 ofertas por búsqueda). Solo se guardan las publicadas en los últimos 7 días que no estén ya en la lista.
3. Cada oferta guarda su ubicación (de ahí sale el filtro por país) y, cuando LinkedIn lo muestra, quién la publicó.
4. Claude le pone segmento y puntaje de 0 a 100; por debajo de 40 pasa a Discarded. Si quedan ofertas sin puntaje, el botón **Analyze pending** sigue con ellas.
5. **Write CV** crea la hoja de vida ajustada a esa oferta y su carta de presentación; queda enlazada a la oferta como **Open CV**, lista para descargar en PDF.

Los tokens de Apify y Anthropic son secretos en Vercel y no se descargan a local: el scan y la escritura de hojas de vida solo funcionan en producción.

### Variables de entorno

La lista completa, con comentarios, está en `.env.example`. Los valores reales viven en Vercel. Para traerlos a local:

```bash
vercel link --project jeissonespinosa-com
vercel env pull .env.local --environment=production
```

`.env.local` apunta a la **base de datos de producción**: lo que se cambie desde local cambia los datos reales.

### Base de datos

Neon Postgres. El esquema completo está en `db/schema.sql` y es idempotente: `npm run db:migrate` se puede ejecutar varias veces.

### Entradas externas

- `POST /api/whatsapp/webhook?token=…` — mensajes de WhatsApp (Evolution API) para el asistente de finanzas.
- `POST /api/work/jobs?token=…` — ofertas de trabajo enviadas por otra automatización (n8n, un script).

## Estructura

```
src/app/[locale]/        sitio público: inicio, blog e imágenes para redes
src/app/crm/             panel privado (layout propio, sin animaciones)
src/app/api/             webhooks de WhatsApp y de ofertas
src/app/sitemap.ts       sitemap.xml
src/app/robots.ts        robots.txt
src/components/          secciones del portfolio; blog/ y crm/ para lo demás
src/content/site.ts      contenido del portfolio
src/content/blog/        artículos en Markdown, por idioma
src/lib/                 gsap, lenis, i18n, blog.ts, og.tsx
src/lib/crm/             lógica del panel: datos, agente, Apify, hojas de vida
src/proxy.ts             redirección de idioma y protección de /crm
db/schema.sql            esquema de la base de datos
scripts/                 migración y hash de contraseña
public/fonts/            General Sans y Clash Display (Fontshare)
public/projects/         capturas de los proyectos
```

## Deploy

Cada push a `main` despliega en Vercel. Antes de hacer push: `npm run lint` y `npm run build`.
