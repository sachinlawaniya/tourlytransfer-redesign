import { headers } from "next/headers";
import { normalizeLocale, type RequestLocaleInfo } from "./i18n-shared";

export * from "./i18n-shared";

export async function getRequestLocale(): Promise<RequestLocaleInfo> {
  const h = await headers();
  const lang = normalizeLocale(h.get("x-tt-lang"));
  const prefix = lang === "en" ? "" : `/${lang}`;
  const pathname = h.get("x-tt-pathname") || "/";
  return {
    lang,
    dir: lang === "ar" ? "rtl" : "ltr",
    prefix,
    pathname,
  };
}
