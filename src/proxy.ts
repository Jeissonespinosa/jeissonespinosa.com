import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, locales } from "@/lib/i18n";
import { SESSION_COOKIE, readSession } from "@/lib/crm/session";

/**
 * - /crm: privado. Sin sesión válida se redirige al login (las páginas y acciones
 *   vuelven a verificar la sesión; esto solo evita servir la interfaz a extraños).
 * - Resto: redirige "/" (y cualquier ruta sin prefijo de idioma) a /es o /en
 *   según el idioma preferido del navegador.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/crm" || pathname.startsWith("/crm/")) {
    const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
    const onLogin = pathname === "/crm/login";
    if (!session && !onLogin) return NextResponse.redirect(new URL("/crm/login", request.url));
    if (session && onLogin) return NextResponse.redirect(new URL("/crm", request.url));
    return NextResponse.next();
  }

  const first = pathname.split("/")[1] ?? "";
  if (isLocale(first)) return NextResponse.next();

  const accept = request.headers.get("accept-language") ?? "";
  const preferred = accept
    .toLowerCase()
    .split(",")
    .map((part) => part.trim().slice(0, 2))
    .find((code) => (locales as readonly string[]).includes(code));

  const url = request.nextUrl.clone();
  url.pathname = `/${preferred ?? defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Excluye assets estáticos y archivos con extensión
  matcher: ["/((?!_next|api|fonts|projects|favicon.ico|.*\\..*).*)"],
};
