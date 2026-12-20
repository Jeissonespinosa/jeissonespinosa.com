import { getSite } from "@/content/site";
import { getPost } from "@/lib/blog";
import { defaultLocale, isLocale } from "@/lib/i18n";
import { ogImage, ogSize } from "@/lib/og";

export const alt = "Jeisson Espinosa — Blog";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const lang = isLocale(locale) ? locale : defaultLocale;
  const site = getSite(lang);
  const post = getPost(lang, slug);
  return ogImage({ eyebrow: site.blog.label, title: post?.title ?? site.name, footer: site.name });
}
