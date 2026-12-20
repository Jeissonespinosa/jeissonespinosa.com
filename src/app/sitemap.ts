import type { MetadataRoute } from "next";
import { common } from "@/content/site";
import { getTranslation, listPosts, postPath } from "@/lib/blog";
import { locales } from "@/lib/i18n";

/** /sitemap.xml: inicio, índice del blog y cada artículo, con sus versiones por idioma. */
export default function sitemap(): MetadataRoute.Sitemap {
  const abs = (path: string) => `${common.url}${path}`;
  const perLocale = (suffix: string) =>
    Object.fromEntries(locales.map((locale) => [locale, abs(`/${locale}${suffix}`)]));

  const entries: MetadataRoute.Sitemap = [];
  for (const locale of locales) {
    const posts = listPosts(locale);
    const latest = posts[0]?.updated;
    entries.push({
      url: abs(`/${locale}`),
      changeFrequency: "monthly",
      priority: 1,
      alternates: { languages: perLocale("") },
    });
    entries.push({
      url: abs(`/${locale}/blog`),
      ...(latest ? { lastModified: latest } : {}),
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: { languages: perLocale("/blog") },
    });
    for (const post of posts) {
      const languages: Record<string, string> = {};
      for (const other of locales) {
        const version = other === locale ? post : getTranslation(post, other);
        if (version) languages[other] = abs(postPath(version));
      }
      entries.push({
        url: abs(postPath(post)),
        lastModified: post.updated,
        changeFrequency: "monthly",
        priority: 0.7,
        alternates: { languages },
      });
    }
  }
  return entries;
}
