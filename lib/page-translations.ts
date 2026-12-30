import de from "@/content/i18n/de.json";
import fr from "@/content/i18n/fr.json";
import es from "@/content/i18n/es.json";
import it from "@/content/i18n/it.json";
import zh from "@/content/i18n/zh.json";
import ar from "@/content/i18n/ar.json";
import clientKeys from "@/content/i18n/client-keys.json";
import { getLocaleDictionary, type SiteLocale } from "./i18n-shared";

type Dict = Record<string, string>;
const PAGE_DICTS: Partial<Record<SiteLocale, Dict>> = { de, fr, es, it, zh, ar };

/** Full page copy per language. Server only, so it never reaches the browser bundle. */
export function getPageDictionary(lang: SiteLocale): Dict {
  return PAGE_DICTS[lang] || {};
}

export function translatePageText(text: string, lang: SiteLocale): string {
  if (lang === "en") return text;
  return getLocaleDictionary(lang)[text] || getPageDictionary(lang)[text] || text;
}

/** Small dictionary for the booking scripts. Existing translations keep priority. */
export function getClientDictionary(lang: SiteLocale): Dict {
  const page = getPageDictionary(lang);
  const out: Dict = {};
  for (const key of clientKeys as string[]) if (page[key]) out[key] = page[key];
  return { ...out, ...getLocaleDictionary(lang) };
}

const SCHEMA_TEXT_KEYS = new Set(["name", "headline", "description", "text", "serviceType"]);

/** Translate the readable text of a JSON-LD block. URLs, prices and IDs are not touched. */
export function localizeSchemaJson(raw: string | null | undefined, lang: SiteLocale): string | null {
  if (!raw) return null;
  if (lang === "en") return raw;
  const walk = (value: unknown, key = ""): unknown => {
    if (typeof value === "string") {
      return SCHEMA_TEXT_KEYS.has(key) ? translatePageText(value.trim(), lang) : value;
    }
    if (Array.isArray(value)) return value.map((v) => walk(v, key));
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, k)]));
    }
    return value;
  };
  try {
    return JSON.stringify(walk(JSON.parse(raw))).replace(/</g, "\\u003c");
  } catch {
    return raw;
  }
}