import { getSite } from "@/content/site";
import { defaultLocale, isLocale } from "@/lib/i18n";
import { ogImage, ogSize } from "@/lib/og";

export const alt = "Jeisson Espinosa — AI Agents & Automation Builder";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const site = getSite(isLocale(locale) ? locale : defaultLocale);
  return ogImage({ eyebrow: site.role, title: site.name, footer: site.availability });
}
