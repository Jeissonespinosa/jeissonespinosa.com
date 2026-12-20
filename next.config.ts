import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Los artículos del blog se leen del disco (src/lib/blog.ts). Las páginas se generan en el build,
  // pero las imágenes para redes de cada artículo se generan al vuelo y necesitan los archivos en el servidor.
  outputFileTracingIncludes: {
    "/*": ["src/content/blog/**/*.md"],
  },
};

export default nextConfig;
