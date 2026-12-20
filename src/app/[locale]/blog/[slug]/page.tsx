import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogChrome from "@/components/blog/BlogChrome";
import PostBody from "@/components/blog/PostBody";
import JsonLd from "@/components/JsonLd";
import { getSite } from "@/content/site";
import { formatDate, getPost, getTranslation, listPosts, postPath } from "@/lib/blog";
import { isLocale, locales, type Locale } from "@/lib/i18n";

type Params = Promise<{ locale: string; slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((locale) => listPosts(locale).map((post) => ({ locale, slug: post.slug })));
}

/** La misma página en cada idioma en que existe, para `hreflang`. */
function languages(post: NonNullable<ReturnType<typeof getPost>>): Record<string, string> {
  const map: Record<string, string> = {};
  for (const locale of locales) {
    const version = locale === post.locale ? post : getTranslation(post, locale);
    if (version) map[locale] = postPath(version);
  }
  map["x-default"] = map.en ?? postPath(post);
  return map;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = isLocale(locale) ? getPost(locale, slug) : null;
  if (!post) return {};
  const site = getSite(post.locale);
  return {
    title: `${post.title} — ${site.name}`,
    description: post.description,
    authors: [{ name: site.name, url: site.url }],
    keywords: post.tags,
    alternates: { canonical: postPath(post), languages: languages(post) },
    openGraph: {
      title: post.title,
      description: post.description,
      url: postPath(post),
      siteName: site.name,
      locale: post.locale === "es" ? "es_CO" : "en_US",
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated,
      authors: [site.name],
      tags: post.tags,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  };
}

export default async function BlogPost({ params }: { params: Params }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const post = getPost(locale, slug);
  if (!post) notFound();

  const site = getSite(locale);
  const otherLocale: Locale = locale === "es" ? "en" : "es";
  const translation = getTranslation(post, otherLocale);
  const more = listPosts(locale).filter((other) => other.slug !== post.slug).slice(0, 3);
  const url = `${site.url}${postPath(post)}`;
  const linkedin = site.socials.find((item) => item.label === "LinkedIn");

  const structured: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      dateModified: post.updated,
      inLanguage: locale,
      keywords: post.tags.join(", "),
      mainEntityOfPage: url,
      image: `${url}/opengraph-image`,
      author: {
        "@type": "Person",
        name: site.name,
        url: site.url,
        jobTitle: site.role,
        ...(linkedin ? { sameAs: [linkedin.href] } : {}),
      },
      publisher: { "@type": "Person", name: site.name, url: site.url },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.blog.home, item: `${site.url}/${locale}` },
        { "@type": "ListItem", position: 2, name: site.blog.label, item: `${site.url}/${locale}/blog` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];
  if (post.faq.length > 0) {
    structured.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: post.faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
  }

  return (
    <BlogChrome site={site} switchHref={translation ? postPath(translation) : `/${otherLocale}/blog`}>
      <JsonLd data={structured} />
      <article className="mx-auto max-w-3xl px-6 pt-12 md:pt-20">
        <nav aria-label="Breadcrumb" className="text-xs uppercase tracking-[0.18em] text-muted">
          <a href={`/${locale}`} className="link-underline hover:text-fg">
            {site.blog.home}
          </a>
          <span className="mx-2 text-accent" aria-hidden>
            /
          </span>
          <a href={`/${locale}/blog`} className="link-underline hover:text-fg">
            {site.blog.label}
          </a>
        </nav>

        <h1 className="mt-8 font-display text-[clamp(2.25rem,5.5vw,3.75rem)] leading-[1.05] font-semibold tracking-tight">
          {post.title}
        </h1>
        <p className="mt-6 text-xl leading-relaxed text-muted">{post.description}</p>

        <div className="mt-8 mb-12 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-4 text-xs uppercase tracking-[0.18em] text-muted">
          <span className="text-fg">{site.name}</span>
          <time dateTime={post.date}>{formatDate(post.date, locale)}</time>
          {post.updated !== post.date && (
            <span>
              {site.blog.updated} <time dateTime={post.updated}>{formatDate(post.updated, locale)}</time>
            </span>
          )}
          <span>
            {post.minutes} {site.blog.minRead}
          </span>
        </div>

        <PostBody blocks={post.blocks} />
      </article>

      {more.length > 0 && (
        <section className="mx-auto mt-20 max-w-3xl px-6">
          <h2 className="section-label">{site.blog.more}</h2>
          <ul className="mt-6 border-t border-line">
            {more.map((other) => (
              <li key={other.slug} className="border-b border-line">
                <a href={postPath(other)} className="group flex items-baseline justify-between gap-6 py-5">
                  <span className="font-display text-xl font-semibold tracking-tight transition-colors duration-300 group-hover:text-accent">
                    {other.title}
                  </span>
                  <span aria-hidden className="text-muted transition-colors group-hover:text-accent">
                    →
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </BlogChrome>
  );
}
