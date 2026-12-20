/**
 * ÚNICO archivo que hay que editar para cambiar el contenido del sitio.
 *
 * - `common`: datos que no cambian con el idioma (nombre, email, redes, proyectos base).
 * - `es` / `en`: textos por idioma. Ambos deben cumplir la interfaz `Content`
 *   para que TypeScript avise si falta algo en alguno de los dos.
 */
import type { Locale } from "@/lib/i18n";

export const common = {
  firstName: "Jeisson",
  lastName: "Espinosa",
  name: "Jeisson Espinosa",
  email: "jeissonespinosar@gmail.com",
  url: "https://www.jeissonespinosa.com",
  socials: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/jeissonespinosa-automation-ia/" },
    { label: "GitHub", href: "https://github.com/Jeissonespinosa" },
    { label: "WhatsApp", href: "https://wa.me/573208205197" },
  ],
} as const;

type Project = {
  title: string;
  category: string;
  description?: string;
  /** Lo que se construyó para el cliente; aparece al pasar el mouse sobre el proyecto. */
  highlights: string[];
  /** Herramientas usadas en el proyecto. */
  stack: string[];
  /** Captura secundaria (p. ej. el CRM) que flota sobre la vista previa. */
  detail?: { image: string; alt: string };
  href: string;
  domain: string;
  image: string;
};

type Service = {
  number: string;
  kicker: string;
  title: string;
  description: string;
  tags: string[];
};

type SectionHeading = {
  label: string;
  title: string[];
  aside?: string;
};

export interface Content {
  role: string;
  intro: string;
  availability: string;
  nav: { label: string; href: string }[];
  ui: {
    scroll: string;
    view: string;
    built: string; // título de la lista que aparece sobre el proyecto
    backToTop: string;
    openMenu: string;
    closeMenu: string;
    goHome: string;
    switchLang: string; // etiqueta del botón que cambia al OTRO idioma
    menu: string;
    close: string;
  };
  stats: string[];
  sections: {
    services: SectionHeading;
    work: SectionHeading;
    experience: SectionHeading;
  };
  services: Service[];
  about: {
    label: string;
    title: [string, string];
    statement: string;
  };
  projects: Project[];
  experience: {
    role: string;
    company: string;
    period: string;
    location: string;
    description: string;
    tags: string[];
  }[];
  /** Actividades fuera del trabajo (trading, deporte); van al final de la experiencia. */
  other: {
    label: string;
    items: { title: string; meta: string; description: string }[];
  };
  contact: {
    label: string;
    title: [string, string];
    subtitle: string;
    copyEmail: string;
    copied: string;
    linkedin: string;
  };
  /** Textos de la interfaz del blog. Los artículos viven en src/content/blog/<idioma>/. */
  blog: {
    label: string;
    title: string[];
    aside: string;
    description: string; // meta descripción del índice
    home: string;
    all: string;
    minRead: string;
    updated: string;
    readMore: string;
    more: string;
    ctaTitle: string;
    ctaText: string;
    ctaButton: string;
  };
}

/* ------------------------------------------------------------------ */
/* Proyectos: datos comunes (imagen, enlace). Los textos van por idioma */
/* ------------------------------------------------------------------ */
const projectBase = {
  spanishStory: {
    href: "https://thespanishstorychannel.com/",
    domain: "thespanishstorychannel.com",
    image: "/projects/thespanishstorychannel.jpg",
    stack: ["Vercel", "n8n", "Supabase", "fal.ai", "ElevenLabs", "Suno", "Hostinger", "Claude Code"],
    detail: { image: "/projects/spanishstory-studio.jpg", alt: "The Spanish Story Channel on YouTube Studio" },
  },
  tropicert: {
    href: "https://www.tropicert.com/",
    domain: "tropicert.com",
    image: "/projects/tropicert.jpg",
    stack: ["Vercel", "n8n", "Supabase", "Claude Code"],
    detail: { image: "/projects/tropicert-crm.jpg", alt: "TropiCert CRM" },
  },
  cdaSumapaz: {
    href: "https://cdasumapaz.com/",
    domain: "cdasumapaz.com",
    image: "/projects/cda-sumapaz.jpg",
    stack: ["Vercel", "Google APIs", "Claude Code"],
  },
  lawwork: {
    href: "https://lawwork.co/",
    domain: "lawwork.co",
    image: "/projects/lawwork.jpg",
    stack: ["Vercel", "n8n", "Supabase", "Claude Code"],
    detail: { image: "/projects/lawwork-contracts.jpg", alt: "LawWork contract generator" },
  },
  raizViva: {
    href: "https://www.raizviva.com.co/",
    domain: "raizviva.com.co",
    image: "/projects/raizviva.jpg",
    stack: ["Vercel", "Wompi", "Claude Code"],
    detail: { image: "/projects/raizviva-crm.jpg", alt: "Raíz Viva CRM: products and inventory" },
  },
  passGallery: {
    href: "https://passgallery.com/",
    domain: "passgallery.com",
    image: "/projects/passgallery.jpg",
    stack: ["Webflow", "n8n", "AWS", "Claude Code"],
    detail: { image: "/projects/passgallery-dashboard.jpg", alt: "Pass Gallery support quality dashboard" },
  },
};

/* ------------------------------------------------------------------ */
/* ESPAÑOL                                                             */
/* ------------------------------------------------------------------ */
const es: Content = {
  role: "AI Agents & Automation Builder",
  intro:
    "Me integro con los equipos, convierto problemas de negocio ambiguos en agentes de IA, integraciones y software a medida, y los llevo a producción.",
  availability: "Abierto a roles de Forward Deployed Engineer",
  nav: [
    { label: "Servicios", href: "#servicios" },
    { label: "Sobre mí", href: "#sobre-mi" },
    { label: "Proyectos", href: "#proyectos" },
    { label: "Experiencia", href: "#experiencia" },
    { label: "Blog", href: "/es/blog" },
    { label: "Contacto", href: "#contacto" },
  ],
  ui: {
    scroll: "Desplázate",
    view: "Ver",
    built: "Lo que construimos",
    backToTop: "Volver arriba",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
    goHome: "Ir al inicio",
    switchLang: "EN",
    menu: "Menú",
    close: "Cerrar",
  },
  stats: [
    "n8n",
    "Claude",
    "Agentes de IA",
    "React · TypeScript · Node.js",
    "APIs y webhooks",
    "CRMs a medida",
    "Next.js",
    "Vercel",
  ],
  sections: {
    services: {
      label: "Servicios",
      title: ["Lo que hago"],
      aside:
        "Del discovery a producción: entiendo el problema con quienes lo viven, construyo la solución y me hago cargo de que funcione.",
    },
    work: {
      label: "Proyectos",
      title: ["Trabajo", "seleccionado"],
      aside:
        "Productos y sitios en producción, construidos para empresas de Estados Unidos y Colombia.",
    },
    experience: {
      label: "Trayectoria",
      title: ["Mi", "experiencia"],
      aside:
        "Automatización con IA, desarrollo full-stack, producto y datos.",
    },
  },
  services: [
    {
      number: "01",
      kicker: "Alto impacto",
      title: "Agentes de IA y automatización",
      description:
        "Agentes autónomos y conversacionales que atienden clientes, califican leads y ejecutan acciones reales dentro de tus sistemas. Diseño de prompts, herramientas y flujos de decisión, iterados contra métricas de producción.",
      tags: [
        "Claude Code",
        "Software de automatización",
        "Automatización de procesos",
        "Automatización de contenido creativo",
        "Automatización de atención al cliente",
      ],
    },
    {
      number: "02",
      kicker: "Hecho a la medida",
      title: "CRMs y software a medida",
      description:
        "CRMs, herramientas internas y software a medida diseñados alrededor de cómo trabaja tu equipo, no al revés. Del modelo de datos a la interfaz, desplegado y con un solo responsable de punta a punta.",
      tags: ["Claude Code", "React", "TypeScript", "Node.js", "PostgreSQL", "CRM a medida", "Herramientas internas"],
    },
    {
      number: "03",
      kicker: "Full-stack",
      title: "Desarrollo web e integraciones",
      description:
        "Aplicaciones y sitios rápidos conectados a los sistemas que ya usas: APIs REST, webhooks, CRMs y pasarelas de pago. Código limpio, pensado para mantenerse.",
      tags: ["Claude Code", "Next.js", "Tailwind", "GSAP", "APIs REST", "Webhooks"],
    },
    {
      number: "04",
      kicker: "Ventas en línea",
      title: "E-commerce",
      description:
        "Tiendas en línea que venden: catálogo, checkout, integraciones de pago y envío, y optimización continua de la conversión.",
      tags: ["Webflow", "Claude Code", "Pasarelas de pago", "Analítica", "A/B testing"],
    },
  ],
  about: {
    label: "Sobre mí",
    title: ["Tecnología", "con criterio"],
    statement:
      "Soy un builder. Me siento dentro del problema del negocio, no al lado. Pregunto por qué antes de cómo, convierto necesidades ambiguas en arquitecturas simples y entrego agentes de IA, integraciones y software a medida que resisten producción. Me hago cargo del resultado de punta a punta: desde la primera llamada de discovery hasta las métricas después del lanzamiento.",
  },
  projects: [
    {
      ...projectBase.passGallery,
      title: "Pass Gallery",
      category: "Sitio web · Webflow",
      description:
        "Plataforma de galerías para fotógrafos. Un agente de IA lee las conversaciones con clientes y evalúa cada atención de soporte; el equipo recibe ese feedback en un dashboard. Además, captación de leads y páginas para campañas.",
      highlights: [
        "Dashboard de feedback para el equipo de soporte",
        "Agente de IA que evalúa las conversaciones de soporte",
        "Lead auditor: búsqueda de leads en Instagram",
        "Páginas de campaña para captar datos y vender",
      ],
    },
    {
      ...projectBase.tropicert,
      title: "TropiCert",
      category: "Plataforma · Next.js",
      description:
        "Organismo de certificación agropecuaria. Sitio corporativo rediseñado y un CRM a medida que sigue cada expediente de certificación, con el onboarding, los recordatorios y la revisión de documentos automatizados.",
      highlights: [
        "Rediseño y creación del sitio web",
        "CRM a medida",
        "Onboarding de clientes automatizado",
        "Recordatorios automáticos por correo",
        "Revisión automática de documentos",
        "Edición de video automatizada para YouTube",
      ],
    },
    {
      ...projectBase.spanishStory,
      title: "The Spanish Story Channel",
      category: "Canal de YouTube · Next.js",
      description:
        "Canal para aprender español con historias cortas nivel A1, automatizado de punta a punta: desde escribir la historia hasta publicarla y medir cómo le va, sin trabajo manual.",
      highlights: [
        "Escritura de historias automatizada",
        "Creación de imágenes automatizada",
        "Creación de videos automatizada",
        "Voz y música automatizadas",
        "Subtítulos automatizados",
        "Creación de Shorts automatizada",
        "Subida a YouTube automatizada",
        "Configuración de YouTube Studio automatizada",
        "Análisis de métricas automatizado",
      ],
    },
    {
      ...projectBase.cdaSumapaz,
      title: "CDA del Sumapaz",
      category: "Sitio web · Next.js",
      description:
        "Centro de diagnóstico automotor en Fusagasugá. Agenda de turnos en línea, contacto por WhatsApp y blog optimizado para búsquedas locales.",
      highlights: [
        "Sitio web",
        "Creación automática de blogs",
        "Agendamiento automatizado",
        "Onboarding automatizado",
      ],
    },
    {
      ...projectBase.lawwork,
      title: "LawWork",
      category: "Sitio web · Webflow",
      description:
        "Firma de abogados especialistas en derecho corporativo. Sitio editorial con blog y catálogo de servicios legales.",
      highlights: [
        "CRM a medida",
        "Automatización de requerimientos de clientes",
        "Notificaciones automáticas a clientes",
        "Creación automática de contratos",
      ],
    },
    {
      ...projectBase.raizViva,
      title: "Raíz Viva",
      category: "Tienda en línea · Next.js",
      description:
        "Tienda en línea de suplementos de belleza y bienestar para mujeres. Sitio con catálogo, carrito y pagos en línea, y un CRM a medida para ventas, inventario y clientas.",
      highlights: [
        "Sitio web y tienda en línea",
        "CRM a medida",
        "Creación de contenido automatizada",
        "Pasarela de pagos",
      ],
    },
  ],
  experience: [
    {
      role: "AI Automation & Custom Software Builder",
      company: "Independiente",
      period: "Jul 2026 – Actualidad",
      location: "Remoto",
      description:
        "Diseño, construyo y despliego automatizaciones con IA y software a medida para mis propios clientes (TropiCert, The Spanish Story Channel, LawWork, CDA del Sumapaz, Raíz Viva). Para Raíz Viva creé la tienda en línea, un CRM a medida, automatizaciones de creación de contenido y la pasarela de pagos. Soy responsable de todo: discovery, construcción, pruebas, entrega y operación.",
      tags: ["Agentes de IA", "CRMs a medida", "n8n", "Claude Code"],
    },
    {
      role: "Business Automation Specialist IA",
      company: "Pass Gallery",
      period: "Mar 2026 – Oct 2026",
      location: "Orlando, Florida · Remoto",
      description:
        "Lidero la transformación hacia la eficiencia operativa diseñando y desplegando ecosistemas de automatización: elimino tareas repetitivas y potencio la adquisición de leads.",
      tags: ["n8n", "IA agéntica", "Automatización"],
    },
    {
      role: "Lead Developer",
      company: "Pass Gallery",
      period: "May 2023 – Abr 2026",
      location: "Orlando, Florida · Remoto",
      description:
        "Desarrollo de la nueva versión del sitio de Pass Gallery en Webflow: galerías, tienda en línea y plataforma de marketing.",
      tags: ["Webflow", "Diseño web", "Marketing"],
    },
    {
      role: "Lead Developer",
      company: "Felix Media",
      period: "Ago 2023 – Jul 2024",
      location: "Estados Unidos · Remoto",
      description:
        "Desarrollo del sitio y la plataforma de Felix Media, agencia de marketing para e-commerce con IA.",
      tags: ["Webflow", "Shopify", "E-commerce"],
    },
    {
      role: "Product Manager Jr",
      company: "Help",
      period: "Oct 2022 – Nov 2023",
      location: "México · Remoto",
      description:
        "Despliegue del producto con servicios de AWS (S3, Route 53, CloudFront) y desarrollo de frontend dentro del equipo de tecnología.",
      tags: ["Diseño de interfaz", "AWS", "Frontend"],
    },
    {
      role: "Data Analyst",
      company: "OMD Colombia",
      period: "Jun 2022 – Ago 2022",
      location: "Bogotá, Colombia",
      description:
        "Reporte semanal unificando Facebook Ads, Google Ads, Campaign Manager y DV360, y limpieza de bases de datos para el estudio de campañas.",
      tags: ["Excel", "Paid media", "Reportes"],
    },
    {
      role: "Data Analyst Jr",
      company: "Autolab",
      period: "Sep 2021 – Mar 2022",
      location: "Colombia",
      description:
        "Ejecución de sprints, A/B testing para optimizar la conversión de remarketing vía WhatsApp y dashboards en Google Data Studio para distintos equipos.",
      tags: ["A/B testing", "Google Data Studio", "Sprints"],
    },
  ],
  other: {
    label: "Otras actividades",
    items: [
      {
        title: "Trader de futuros",
        meta: "Nasdaq · Oro · Desde 2018",
        description:
          "Opero futuros del Nasdaq y del oro con estrategias definidas y gestión de riesgo estricta. He sido fondeado cuatro veces por firmas de trading: dos cuentas de 100.000 USD, una de 50.000 USD y una de 9.000 USD.",
      },
      {
        title: "Tenis de mesa",
        meta: "Bogotá · Jugador de competencia",
        description: "Puesto 60 en el ranking de jugadores de tenis de mesa de Bogotá (marzo de 2023).",
      },
    ],
  },
  contact: {
    label: "Contacto",
    title: ["Hablemos", "de lo que sigue"],
    subtitle:
      "¿Buscas un Forward Deployed Engineer, o tienes un problema de negocio que necesita un agente, una integración o software a medida en producción? Escríbeme.",
    copyEmail: "Copiar email",
    copied: "¡Copiado!",
    linkedin: "LinkedIn",
  },
  blog: {
    label: "Blog",
    title: ["Notas de", "campo"],
    aside:
      "Respuestas directas sobre agentes de IA, automatización y software a medida, escritas desde proyectos que están en producción.",
    description:
      "Guías prácticas sobre agentes de IA, automatización con n8n, WhatsApp y CRMs a medida para negocios, escritas por Jeisson Espinosa.",
    home: "Inicio",
    all: "Todos los artículos",
    minRead: "min de lectura",
    updated: "Actualizado",
    readMore: "Leer artículo",
    more: "Sigue leyendo",
    ctaTitle: "¿Tienes un proceso que quieres automatizar?",
    ctaText:
      "Cuéntame qué hace tu equipo a mano todos los días y te digo, sin compromiso, qué vale la pena automatizar y qué no.",
    ctaButton: "Escríbeme por WhatsApp",
  },
};

/* ------------------------------------------------------------------ */
/* ENGLISH                                                             */
/* ------------------------------------------------------------------ */
const en: Content = {
  role: "AI Agents & Automation Builder",
  intro:
    "I embed with teams, turn ambiguous business problems into AI agents, integrations and custom software, and ship them to production.",
  availability: "Open to Forward Deployed Engineer roles",
  nav: [
    { label: "Services", href: "#servicios" },
    { label: "About", href: "#sobre-mi" },
    { label: "Work", href: "#proyectos" },
    { label: "Experience", href: "#experiencia" },
    { label: "Blog", href: "/en/blog" },
    { label: "Contact", href: "#contacto" },
  ],
  ui: {
    scroll: "Scroll",
    view: "View",
    built: "What we built",
    backToTop: "Back to top",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    goHome: "Go to top",
    switchLang: "ES",
    menu: "Menu",
    close: "Close",
  },
  stats: [
    "n8n",
    "Claude",
    "AI agents",
    "React · TypeScript · Node.js",
    "APIs & webhooks",
    "Custom CRMs",
    "Next.js",
    "Vercel",
  ],
  sections: {
    services: {
      label: "Services",
      title: ["What I do"],
      aside:
        "From discovery to production: I scope the problem with the people who live it, build the solution and own how it runs.",
    },
    work: {
      label: "Work",
      title: ["Selected", "projects"],
      aside: "Live products and sites built for companies in the United States and Colombia.",
    },
    experience: {
      label: "Career",
      title: ["My", "experience"],
      aside:
        "AI automation, full-stack development, product and data.",
    },
  },
  services: [
    {
      number: "01",
      kicker: "High impact",
      title: "AI agents & automation",
      description:
        "Autonomous and conversational agents that serve customers, qualify leads and take real actions inside your systems. Prompts, tools and decision flows, iterated against production metrics.",
      tags: [
        "Claude Code",
        "Automation software",
        "Process automation",
        "Creative content automation",
        "Customer service automation",
      ],
    },
    {
      number: "02",
      kicker: "Built to fit",
      title: "Custom CRMs & software",
      description:
        "CRMs, internal tools and custom software designed around how your team actually works, not the other way around. From data model to interface, deployed and owned end to end.",
      tags: ["Claude Code", "React", "TypeScript", "Node.js", "PostgreSQL", "Custom CRM", "Internal tools"],
    },
    {
      number: "03",
      kicker: "Full-stack",
      title: "Web development & integrations",
      description:
        "Fast apps and websites wired into the systems you already run: REST APIs, webhooks, CRMs and payment gateways. Clean code, built to be maintained.",
      tags: ["Claude Code", "Next.js", "Tailwind", "GSAP", "REST APIs", "Webhooks"],
    },
    {
      number: "04",
      kicker: "Online sales",
      title: "E-commerce",
      description:
        "Online stores that sell: catalog, checkout, payment and shipping integrations, and continuous conversion optimization.",
      tags: ["Webflow", "Claude Code", "Payment gateways", "Analytics", "A/B testing"],
    },
  ],
  about: {
    label: "About me",
    title: ["Technology", "with judgment"],
    statement:
      "I'm a builder. I sit inside the business problem, not next to it. I ask why before how, turn ambiguous needs into simple architectures, and ship AI agents, integrations and custom software that hold up in production. I own the outcome end to end, from the first discovery call to the metrics after launch.",
  },
  projects: [
    {
      ...projectBase.passGallery,
      title: "Pass Gallery",
      category: "Website · Webflow",
      description:
        "Gallery platform for photographers. An AI agent reads customer conversations and scores every support reply, and the team gets that feedback in a dashboard. Plus lead sourcing and landing pages for live campaigns.",
      highlights: [
        "Feedback dashboard for the support team",
        "AI agent that evaluates support conversations",
        "Lead auditor: Instagram lead sourcing",
        "Campaign pages for lead capture and sales",
      ],
    },
    {
      ...projectBase.tropicert,
      title: "TropiCert",
      category: "Platform · Next.js",
      description:
        "Agricultural certification body. A redesigned corporate site and a custom CRM that tracks every certification file, with onboarding, reminders and document review automated.",
      highlights: [
        "Website redesign and build",
        "Custom CRM",
        "Automated client onboarding",
        "Automated email reminders",
        "Automated document review",
        "Automated video editing for YouTube",
      ],
    },
    {
      ...projectBase.spanishStory,
      title: "The Spanish Story Channel",
      category: "YouTube channel · Next.js",
      description:
        "A channel that teaches Spanish through short A1-level stories, automated end to end: from writing the story to publishing it and measuring how it performs, with no manual work.",
      highlights: [
        "Automated story writing",
        "Automated image creation",
        "Automated video creation",
        "Automated voiceover and music",
        "Automated subtitles",
        "Automated Shorts creation",
        "Automated YouTube uploads",
        "Automated YouTube Studio setup",
        "Automated metrics analysis",
      ],
    },
    {
      ...projectBase.cdaSumapaz,
      title: "CDA del Sumapaz",
      category: "Website · Next.js",
      description:
        "Vehicle inspection center in Fusagasugá. Online appointment booking, WhatsApp contact and a blog optimized for local search.",
      highlights: [
        "Website",
        "Automated blog creation",
        "Automated appointment scheduling",
        "Automated onboarding",
      ],
    },
    {
      ...projectBase.lawwork,
      title: "LawWork",
      category: "Website · Webflow",
      description:
        "Corporate law firm. Editorial website with a blog and a catalog of legal services.",
      highlights: [
        "Custom CRM",
        "Client request automation",
        "Automated client notifications",
        "Automated contract creation",
      ],
    },
    {
      ...projectBase.raizViva,
      title: "Raíz Viva",
      category: "Online store · Next.js",
      description:
        "Online store for women's beauty and wellness supplements. Website with catalog, cart and online payments, plus a custom CRM for sales, inventory and customers.",
      highlights: [
        "Website and online store",
        "Custom CRM",
        "Automated content creation",
        "Payment gateway",
      ],
    },
  ],
  experience: [
    {
      role: "AI Automation & Custom Software Builder",
      company: "Independent",
      period: "Jul 2026 – Present",
      location: "Remote",
      description:
        "I design, build and deploy AI automations and custom software for my own clients (TropiCert, The Spanish Story Channel, LawWork, CDA del Sumapaz, Raíz Viva). For Raíz Viva I built the online store, a custom CRM, content creation automations and the payment gateway. I own every step: discovery, build, testing, delivery and day-to-day operation.",
      tags: ["AI agents", "Custom CRMs", "n8n", "Claude Code"],
    },
    {
      role: "Business Automation Specialist AI",
      company: "Pass Gallery",
      period: "Mar 2026 – Oct 2026",
      location: "Orlando, Florida · Remote",
      description:
        "I lead the shift toward operational efficiency by designing and deploying automation ecosystems: removing repetitive tasks and boosting lead acquisition.",
      tags: ["n8n", "Agentic AI", "Automation"],
    },
    {
      role: "Lead Developer",
      company: "Pass Gallery",
      period: "May 2023 – Apr 2026",
      location: "Orlando, Florida · Remote",
      description:
        "Built the new version of the Pass Gallery site in Webflow: galleries, online store and marketing platform.",
      tags: ["Webflow", "Web design", "Marketing"],
    },
    {
      role: "Lead Developer",
      company: "Felix Media",
      period: "Aug 2023 – Jul 2024",
      location: "United States · Remote",
      description:
        "Built the website and platform for Felix Media, an e-commerce marketing agency powered by AI.",
      tags: ["Webflow", "Shopify", "E-commerce"],
    },
    {
      role: "Product Manager Jr",
      company: "Help",
      period: "Oct 2022 – Nov 2023",
      location: "Mexico · Remote",
      description:
        "Deployed the product on AWS (S3, Route 53, CloudFront) and developed the frontend as part of the technology team.",
      tags: ["UI design", "AWS", "Frontend"],
    },
    {
      role: "Data Analyst",
      company: "OMD Colombia",
      period: "Jun 2022 – Aug 2022",
      location: "Bogotá, Colombia",
      description:
        "Weekly reporting unifying Facebook Ads, Google Ads, Campaign Manager and DV360, plus database cleanup for campaign analysis.",
      tags: ["Excel", "Paid media", "Reporting"],
    },
    {
      role: "Data Analyst Jr",
      company: "Autolab",
      period: "Sep 2021 – Mar 2022",
      location: "Colombia",
      description:
        "Ran sprints, A/B tests to optimize WhatsApp remarketing conversion, and built Google Data Studio dashboards for several teams.",
      tags: ["A/B testing", "Google Data Studio", "Sprints"],
    },
  ],
  other: {
    label: "Other activities",
    items: [
      {
        title: "Futures trader",
        meta: "Nasdaq · Gold · Since 2018",
        description:
          "I trade Nasdaq and gold futures with defined strategies and strict risk management. Funded four times by proprietary trading firms: two $100,000 accounts, one $50,000 and one $9,000.",
      },
      {
        title: "Table tennis",
        meta: "Bogotá · Competitive player",
        description: "Ranked #60 among table tennis players in Bogotá (March 2023).",
      },
    ],
  },
  contact: {
    label: "Contact",
    title: ["Let's talk", "about what's next"],
    subtitle:
      "Hiring a Forward Deployed Engineer, or have a business problem that needs an agent, an integration or custom software in production? Send me a message.",
    copyEmail: "Copy email",
    copied: "Copied!",
    linkedin: "LinkedIn",
  },
  blog: {
    label: "Blog",
    title: ["Field", "notes"],
    aside:
      "Straight answers about AI agents, automation and custom software, written from projects that are running in production.",
    description:
      "Practical guides on AI agents, n8n automation, WhatsApp and custom CRMs for businesses, written by Jeisson Espinosa.",
    home: "Home",
    all: "All articles",
    minRead: "min read",
    updated: "Updated",
    readMore: "Read article",
    more: "Keep reading",
    ctaTitle: "Have a process you want to automate?",
    ctaText:
      "Tell me what your team does by hand every day and I will tell you, no strings attached, what is worth automating and what is not.",
    ctaButton: "Message me on WhatsApp",
  },
};

const content: Record<Locale, Content> = { es, en };

export function getSite(locale: Locale) {
  return { ...common, ...content[locale], locale };
}

export type Site = ReturnType<typeof getSite>;
