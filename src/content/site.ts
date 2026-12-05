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
  url: "https://jeissonespinosa.com",
  socials: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/jeissonespinosaproduct/" },
    { label: "GitHub", href: "https://github.com/Jeissonespinosa" },
  ],
} as const;

type Project = {
  title: string;
  category: string;
  description?: string;
  /** Lo que se construyó para el cliente; aparece al pasar el mouse sobre el proyecto. */
  highlights: string[];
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
  contact: {
    label: string;
    title: [string, string];
    subtitle: string;
    copyEmail: string;
    copied: string;
    linkedin: string;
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
  },
  tropicert: {
    href: "https://www.tropicert.com/",
    domain: "tropicert.com",
    image: "/projects/tropicert.jpg",
  },
  cdaSumapaz: {
    href: "https://cdasumapaz.com/",
    domain: "cdasumapaz.com",
    image: "/projects/cda-sumapaz.jpg",
  },
  lawwork: {
    href: "https://lawwork.co/",
    domain: "lawwork.co",
    image: "/projects/lawwork.jpg",
  },
  passGallery: {
    href: "https://passgallery.com/",
    domain: "passgallery.com",
    image: "/projects/passgallery.jpg",
  },
};

/* ------------------------------------------------------------------ */
/* ESPAÑOL                                                             */
/* ------------------------------------------------------------------ */
const es: Content = {
  role: "AI Builder · Agentes, automatización y software a medida",
  intro:
    "Me integro con los equipos, convierto problemas de negocio ambiguos en agentes de IA, integraciones y software a medida, y los llevo a producción.",
  availability: "Abierto a roles de Forward Deployed Engineer",
  nav: [
    { label: "Servicios", href: "#servicios" },
    { label: "Sobre mí", href: "#sobre-mi" },
    { label: "Proyectos", href: "#proyectos" },
    { label: "Experiencia", href: "#experiencia" },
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
        "Automatización con IA, desarrollo full-stack, producto, datos y cerca de 8 años en los mercados financieros.",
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
      tags: ["React", "TypeScript", "Node.js", "PostgreSQL", "CRM a medida", "Herramientas internas"],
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
      highlights: [
        "Automatización de procesos",
        "Generación automática de leads",
        "Soporte al cliente automatizado",
      ],
    },
    {
      ...projectBase.tropicert,
      title: "TropiCert",
      category: "Plataforma · Next.js",
      description:
        "Organismo de certificación agropecuaria. Sitio corporativo con portal de operadores, documentos y solicitud de certificación en línea.",
      highlights: [
        "CRM a medida",
        "Onboarding de clientes automatizado",
        "Recordatorios automáticos por correo",
        "Revisión automática de documentos",
        "Edición de video automatizada para YouTube",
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
      ...projectBase.spanishStory,
      title: "The Spanish Story Channel",
      category: "Sitio web · Next.js",
      description:
        "Plataforma para aprender español con historias cortas nivel A1: videos, guías de estudio descargables y un juego interactivo.",
      highlights: [
        "Generación de historias",
        "Creación de imágenes",
        "Creación de videos",
        "Textos y subtítulos",
        "Subida automática a YouTube",
        "Creación de Shorts",
        "Títulos, descripciones y etiquetas",
        "Configuración de YouTube Studio",
        "Análisis de métricas",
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
  ],
  experience: [
    {
      role: "Business Automation Specialist IA",
      company: "Pass Gallery",
      period: "Mar 2026 – Sep 2026",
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
      role: "Trader independiente",
      company: "Mercados financieros",
      period: "2018 – Actualidad",
      location: "Remoto",
      description:
        "Cerca de 8 años operando en mercados financieros con análisis técnico, gestión de riesgo y estrategias definidas. Disciplina y decisiones basadas en datos.",
      tags: ["Análisis técnico", "Gestión de riesgo", "Futuros"],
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
  contact: {
    label: "Contacto",
    title: ["Hablemos", "de lo que sigue"],
    subtitle:
      "¿Buscas un Forward Deployed Engineer, o tienes un problema de negocio que necesita un agente, una integración o software a medida en producción? Escríbeme.",
    copyEmail: "Copiar email",
    copied: "¡Copiado!",
    linkedin: "LinkedIn",
  },
};

/* ------------------------------------------------------------------ */
/* ENGLISH                                                             */
/* ------------------------------------------------------------------ */
const en: Content = {
  role: "AI Builder · Agents, Automation & Custom Software",
  intro:
    "I embed with teams, turn ambiguous business problems into AI agents, integrations and custom software, and ship them to production.",
  availability: "Open to Forward Deployed Engineer roles",
  nav: [
    { label: "Services", href: "#servicios" },
    { label: "About", href: "#sobre-mi" },
    { label: "Work", href: "#proyectos" },
    { label: "Experience", href: "#experiencia" },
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
        "AI automation, full-stack development, product, data and about 8 years in the financial markets.",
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
      tags: ["React", "TypeScript", "Node.js", "PostgreSQL", "Custom CRM", "Internal tools"],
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
      highlights: [
        "Process automation",
        "Automated lead generation",
        "Automated customer support",
      ],
    },
    {
      ...projectBase.tropicert,
      title: "TropiCert",
      category: "Platform · Next.js",
      description:
        "Agricultural certification body. Corporate site with an operators portal, document center and online certification requests.",
      highlights: [
        "Custom CRM",
        "Automated client onboarding",
        "Automated email reminders",
        "Automated document review",
        "Automated video editing for YouTube",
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
      ...projectBase.spanishStory,
      title: "The Spanish Story Channel",
      category: "Website · Next.js",
      description:
        "A platform to learn Spanish through short A1-level stories: videos, downloadable study guides and an interactive game.",
      highlights: [
        "Story generation",
        "Image creation",
        "Video creation",
        "On-screen text and captions",
        "Automated YouTube uploads",
        "Shorts creation",
        "Titles, descriptions and tags",
        "YouTube Studio setup",
        "Metrics analysis",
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
  ],
  experience: [
    {
      role: "Business Automation Specialist AI",
      company: "Pass Gallery",
      period: "Mar 2026 – Sep 2026",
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
      role: "Independent Trader",
      company: "Financial markets",
      period: "2018 – Present",
      location: "Remote",
      description:
        "About 8 years trading financial markets with technical analysis, risk management and defined strategies. Discipline and data-driven decisions.",
      tags: ["Technical analysis", "Risk management", "Futures"],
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
  contact: {
    label: "Contact",
    title: ["Let's talk", "about what's next"],
    subtitle:
      "Hiring a Forward Deployed Engineer, or have a business problem that needs an agent, an integration or custom software in production? Send me a message.",
    copyEmail: "Copy email",
    copied: "Copied!",
    linkedin: "LinkedIn",
  },
};

const content: Record<Locale, Content> = { es, en };

export function getSite(locale: Locale) {
  return { ...common, ...content[locale], locale };
}

export type Site = ReturnType<typeof getSite>;
