import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

/**
 * Imagen para compartir en redes (Open Graph), con los colores del sitio.
 * Usa la fuente por defecto de `next/og`: las del sitio están en woff2, que no admite.
 */
export function ogImage({ eyebrow, title, footer }: { eyebrow: string; title: string; footer: string }) {
  const long = title.length > 60;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          backgroundColor: "#0a0a0a",
          backgroundImage: "radial-gradient(circle at 85% 110%, rgba(212,255,63,0.22), rgba(212,255,63,0) 55%)",
          color: "#f2f0eb",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 26, letterSpacing: 5, color: "#8b8b86" }}>
          <span style={{ color: "#d4ff3f", marginRight: 14 }}>/</span>
          {eyebrow.toUpperCase()}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: long ? 64 : 84,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: -2,
            maxWidth: 1000,
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28 }}>
          <div style={{ display: "flex" }}>{footer}</div>
          <div style={{ display: "flex", color: "#d4ff3f" }}>jeissonespinosa.com</div>
        </div>
      </div>
    ),
    ogSize,
  );
}
