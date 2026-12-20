import { notFound } from "next/navigation";
import { getSite } from "@/content/site";
import { isLocale } from "@/lib/i18n";
import JsonLd from "@/components/JsonLd";
import Nav from "@/components/Nav";
import Preloader from "@/components/Preloader";
import Hero from "@/components/Hero";
import Services from "@/components/Services";
import About from "@/components/About";
import Work from "@/components/Work";
import Experience from "@/components/Experience";
import Contact from "@/components/Contact";
import WhatsAppButton from "@/components/WhatsAppButton";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const site = getSite(locale);
  const whatsapp = site.socials.find((item) => item.label === "WhatsApp");

  const sameAs = site.socials.filter((item) => item.label !== "WhatsApp").map((item) => item.href);
  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": `${site.url}/#person`,
      name: site.name,
      url: site.url,
      jobTitle: site.role,
      description: site.intro,
      email: `mailto:${site.email}`,
      sameAs,
      knowsAbout: site.stats,
      knowsLanguage: ["es", "en"],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: site.name,
      url: site.url,
      inLanguage: locale,
      author: { "@id": `${site.url}/#person` },
    },
  ];

  return (
    <>
      <Preloader site={site} />
      <JsonLd data={structured} />
      <Nav site={site} />
      <main>
        <Hero site={site} />
        <Services site={site} />
        <About site={site} />
        <Work site={site} />
        <Experience site={site} />
      </main>
      <Contact site={site} />
      {whatsapp && <WhatsAppButton href={whatsapp.href} label={locale === "es" ? "Escríbeme por WhatsApp" : "Message me on WhatsApp"} />}
    </>
  );
}
