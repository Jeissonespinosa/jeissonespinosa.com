import { z } from "zod";

/**
 * Variables de una hoja de vida. Sigue el estándar abierto JSON Resume
 * (https://jsonresume.org/schema): basics, skills, work, projects, education, languages.
 * Lo usan el servidor (validar al guardar) y el editor con vista previa.
 */
const text = z.string().trim();

export const ResumeData = z.object({
  basics: z.object({
    name: text.min(1, "basics.name is required"),
    /** Titular bajo el nombre, p. ej. "AI Agents & Automation Builder". */
    label: text.default(""),
    email: text.default(""),
    phone: text.default(""),
    location: text.default(""),
    website: text.default(""),
    linkedin: text.default(""),
    github: text.default(""),
    /** Párrafo de 2 a 4 líneas, escrito para el tipo de rol de esta versión. */
    summary: text.default(""),
  }),
  /** Grupos de habilidades: { name: "AI & automation", keywords: ["n8n", "Claude"] }. */
  skills: z.array(z.object({ name: text, keywords: z.array(text).default([]) })).default([]),
  /** Experiencia, de la más reciente a la más antigua. */
  work: z
    .array(
      z.object({
        position: text,
        company: text,
        location: text.default(""),
        start: text.default(""),
        end: text.default(""),
        /** Logros: verbo de acción + qué construiste + resultado medible si lo hay. */
        highlights: z.array(text).default([]),
      }),
    )
    .default([]),
  projects: z
    .array(
      z.object({
        name: text,
        description: text.default(""),
        url: text.default(""),
        highlights: z.array(text).default([]),
        stack: z.array(text).default([]),
      }),
    )
    .default([]),
  education: z
    .array(z.object({ institution: text, area: text.default(""), start: text.default(""), end: text.default("") }))
    .default([]),
  languages: z.array(z.object({ language: text, fluency: text.default("") })).default([]),
  /** Carta para el formulario de postulación de una vacante. No sale en la hoja de vida. */
  coverLetter: text.default(""),
});

export type ResumeData = z.infer<typeof ResumeData>;

/** Punto de partida de cada versión nueva: los datos reales del perfil, listos para ajustar. */
export function defaultResume(label = "AI Agents & Automation Builder"): ResumeData {
  return {
    basics: {
      name: "Jeisson Espinosa",
      label,
      email: "jeissonespinosar@gmail.com",
      phone: "+57 320 820 5197",
      location: "Bogotá, Colombia · Remote",
      website: "jeissonespinosa.com",
      linkedin: "linkedin.com/in/jeissonespinosa-automation-ia",
      github: "github.com/Jeissonespinosa",
      summary:
        "I build AI agents, automations and custom software that run in production for real businesses. I work directly with the people who have the problem: I ask why before how, turn an ambiguous need into a simple architecture, build it, deploy it and stay with it after launch.",
    },
    skills: [
      { name: "AI & automation", keywords: ["AI agents", "n8n", "Claude", "Claude Code", "Prompt design", "Apify"] },
      { name: "Full-stack", keywords: ["React", "TypeScript", "Node.js", "Next.js", "Supabase", "PostgreSQL"] },
      { name: "Integrations & cloud", keywords: ["REST APIs", "Webhooks", "Vercel", "AWS", "Webflow"] },
    ],
    work: [
      {
        position: "AI Automation & Custom Software Builder",
        company: "Independent",
        location: "Remote",
        start: "Jul 2026",
        end: "Present",
        highlights: [
          "Design, build and deploy AI automations and custom software for my own clients, owning discovery, build, testing, delivery and operation.",
          "TropiCert: redesigned the website and built a custom CRM that tracks every certification file, with automated client onboarding, email reminders and document review.",
          "The Spanish Story Channel: automated a YouTube channel end to end, from story writing, images, video, voice and subtitles to Shorts, uploads and metrics analysis.",
          "LawWork: built a custom CRM with automated client requests, notifications and contract creation.",
          "Raíz Viva: built the online store, a custom CRM for sales and inventory, content creation automations and the payment gateway.",
        ],
      },
      {
        position: "Business Automation Specialist, AI",
        company: "Pass Gallery",
        location: "Orlando, FL · Remote",
        start: "Mar 2026",
        end: "Oct 2026",
        highlights: [
          "Promoted to this role after three years as Lead Developer; owned automation end to end.",
          "Built an AI agent that reads customer conversations and evaluates each support reply, plus a dashboard the support team uses to review that feedback.",
          "Built a lead auditor with n8n and Apify that sources leads from Instagram, enriches profiles and filters for high-value prospects.",
          "Designed n8n workflows connecting APIs, databases and internal tools, removing repetitive manual work.",
        ],
      },
      {
        position: "Lead Developer",
        company: "Pass Gallery",
        location: "Orlando, FL · Remote",
        start: "May 2023",
        end: "Apr 2026",
        highlights: [
          "Led the development of the new passgallery.com in Webflow and shipped it on the agreed launch date.",
          "Connected the site to Pic-Time services with JavaScript.",
          "Led a second phase with new pages, animations, directories and A/B testing in VWO.",
        ],
      },
      {
        position: "Lead Developer",
        company: "Felix Media",
        location: "United States · Remote",
        start: "Aug 2023",
        end: "Jul 2024",
        highlights: [
          "Migrated the Felix Media site from WordPress to Webflow and built 6 new pages.",
          "Helped move the Hypoair e-commerce store from WordPress to Shopify, fixing responsive design problems on mobile.",
        ],
      },
      {
        position: "Product Manager Jr",
        company: "Help",
        location: "Mexico · Remote",
        start: "Oct 2022",
        end: "Nov 2023",
        highlights: [
          "Deployed the product on AWS (S3, Route 53, CloudFront).",
          "Built frontend components in React with Storybook; supported product design with journeys, wireframes and prototypes in Figma.",
        ],
      },
      {
        position: "Data Analyst",
        company: "OMD Colombia",
        location: "Bogotá, Colombia",
        start: "Jun 2022",
        end: "Aug 2022",
        highlights: [
          "Built the weekly report unifying Facebook Ads, Google Ads, Campaign Manager and DV360, and dashboards in Google Data Studio.",
        ],
      },
    ],
    projects: [],
    education: [
      { institution: "Platzi", area: "", start: "", end: "" },
      { institution: "Y Combinator Startup School", area: "", start: "", end: "" },
    ],
    languages: [
      { language: "Spanish", fluency: "Native" },
      { language: "English", fluency: "C1" },
    ],
    coverLetter: "",
  };
}
