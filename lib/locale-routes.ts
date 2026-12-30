import { routes } from "@/content/routes";
import { SUPPORTED_LOCALES, type SiteLocale } from "./i18n-shared";

const SITE_URL = "https://tourlytransfer.com";

/** Pages that stay in English only. Blog articles are English only as well. */
const ENGLISH_ONLY = new Set([
  "/blog/",
  "/faq/",
  "/privacy-policy/",
  "/terms/",
  "/impressum/",
  "/cancellation-policy/",
  "/booking-success/",
]);

export function isTranslatedRoute(path: string): boolean {
  return Boolean(routes[path]) && !path.startsWith("/blog-") && !ENGLISH_ONLY.has(path);
}

export function localizedUrl(path: string, lang: SiteLocale): string {
  return `${SITE_URL}${lang === "en" ? "" : `/${lang}`}${path}`;
}

/** hreflang map for a translated page, x-default included. */
export function languageAlternates(path: string): Record<string, string> | undefined {
  if (!isTranslatedRoute(path)) return undefined;
  const map: Record<string, string> = {};
  for (const lang of SUPPORTED_LOCALES) map[lang] = localizedUrl(path, lang);
  map["x-default"] = localizedUrl(path, "en");
  return map;
}