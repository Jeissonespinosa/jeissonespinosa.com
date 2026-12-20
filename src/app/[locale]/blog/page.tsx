import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogChrome from "@/components/blog/BlogChrome";
import JsonLd from "@/components/JsonLd";
import { getSite } from "@/content/site";
import { formatDate, listPosts, postPath } from "@/lib/blog";
import { isLocale } from "@/lib/i18n";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const site = getSite(locale);
  const title = `${site.blog.label} — ${site.name}`;
  return {
    title,
    description: site.blog.description,
    alternates: {
      canonical: `/${locale}/blog`,
      languages: { es: "/es/blog", en: "/en/blog", "x-default": "/en/blog" },
    },
    openGraph: {
      title,
      description: site.blog.description,
      url: `/${locale}/blog`,
      siteName: site.name,
      locale: locale === "es" ? "es_CO" : "en_US",
      type: "website",
    },
  };
}

export default async function BlogIndex({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const site = getSite(locale);
  const posts = listPosts(locale);
  const otherLocale = locale === "es" ? "en" : "es";

  return (
    <BlogChrome site={site} switchHref={`/${otherLocale}/blog`}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: `${site.blog.label} — ${site.name}`,
          description: site.blog.description,
          url: `${site.url}/${locale}/blog`,
          inLanguage: locale,
          author: { "@type": "Person", name: site.name, url: site.url },
          blogPost: posts.map((post) => ({
            "@type": "BlogPosting",
            headline: post.title,
            url: `${site.url}${postPath(post)}`,
            datePublished: post.date,
          })),
        }}
      />
      <div className="px-6 pt-16 md:px-10 md:pt-24">
        <span className="section-label">{site.blog.label}</span>
        <div className="mt-6 grid gap-8 md:grid-cols-12 md:items-end">
          <h1 className="display text-[clamp(2.8rem,7.5vw,7.5rem)] md:col-span-8">
            {site.blog.title.map((line, i) => (
              <span key={line} className={`block ${i >= 1 ? "text-muted" : ""}`}>
                {line}
              </span>
            ))}
          </h1>
          <p className="text-base leading-relaxed text-muted md:col-span-4">{site.blog.aside}</p>
        </div>

        <ul className="mt-16 border-t border-line">
          {posts.map((post) => (
            <li key={post.slug} className="border-b border-line">
              <a href={postPath(post)} className="group grid gap-4 py-9 md:grid-cols-12 md:gap-8">
                <div className="text-xs uppercase tracking-[0.18em] text-muted md:col-span-3 md:pt-2">
                  <time dateTime={post.date}>{formatDate(post.date, locale)}</time>
                  <span className="mt-1 block">
                    {post.minutes} {site.blog.minRead}
                  </span>
                </div>
                <div className="md:col-span-7">
                  <h2 className="font-display text-2xl leading-tight font-semibold tracking-tight transition-colors duration-300 group-hover:text-accent md:text-[2rem]">
                    {post.title}
                  </h2>
                  <p className="mt-3 max-w-2xl leading-relaxed text-muted">{post.description}</p>
                </div>
                <div className="hidden items-start justify-end text-2xl text-muted transition-all duration-500 ease-out-expo group-hover:translate-x-1 group-hover:text-accent md:col-span-2 md:flex">
                  <span aria-hidden>→</span>
                  <span className="sr-only">{site.blog.readMore}</span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </BlogChrome>
  );
}
