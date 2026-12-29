import { NextRequest, NextResponse } from "next/server";

const LOCALES = new Set(["de", "fr", "es", "it", "zh", "ar"]);
const STATIC_EXT_RE =
  /\.(?:css|js|mjs|map|webp|png|jpe?g|gif|svg|ico|woff2?|ttf|eot|pdf|xml|txt|json)$/i;

export function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/assets") ||
    pathname.startsWith("/scripts") ||
    pathname.startsWith("/uploads") ||
    STATIC_EXT_RE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const requestHeaders = new Headers(req.headers);
  const prefixMatch = pathname.match(/^\/(de|fr|es|it|zh|ar)(?=\/|$)/i);

  if (prefixMatch) {
    const lang = prefixMatch[1].toLowerCase();
    let stripped = pathname.slice(prefixMatch[0].length) || "/";
    if (stripped !== "/" && !stripped.endsWith("/") && !/\.html$/i.test(stripped)) {
      stripped = `${stripped}/`;
    }
    requestHeaders.set("x-tt-lang", lang);
    requestHeaders.set("x-tt-locale-prefix", `/${lang}`);
    requestHeaders.set("x-tt-pathname", stripped);

    const rewriteUrl = req.nextUrl.clone();
    rewriteUrl.pathname = stripped;
    return NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
  }

  const queryLang = (searchParams.get("lang") || "").trim().toLowerCase();
  const lang = LOCALES.has(queryLang) ? queryLang : "en";
  requestHeaders.set("x-tt-lang", lang);
  requestHeaders.set("x-tt-locale-prefix", lang === "en" ? "" : `/${lang}`);
  requestHeaders.set("x-tt-pathname", pathname || "/");

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
