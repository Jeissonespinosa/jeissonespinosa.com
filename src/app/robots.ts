import type { MetadataRoute } from "next";
import { common } from "@/content/site";

/** /robots.txt: todo el sitio público es rastreable; el panel privado y las APIs no. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/crm", "/api/"] },
    sitemap: `${common.url}/sitemap.xml`,
    host: common.url,
  };
}
