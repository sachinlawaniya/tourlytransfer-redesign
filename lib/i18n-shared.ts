import type { MarkupNode } from "@/components/markup";
import { UI_TRANSLATIONS } from "./i18n-dict";

export { UI_TRANSLATIONS };

export const SUPPORTED_LOCALES = ["en", "de", "fr", "es", "it", "zh", "ar"] as const;
export type SiteLocale = (typeof SUPPORTED_LOCALES)[number];

export interface RequestLocaleInfo {
  lang: SiteLocale;
  dir: "ltr" | "rtl";
  prefix: string;
  pathname: string;
}

export function normalizeLocale(raw?: string | null): SiteLocale {
  const code = String(raw || "en").trim().toLowerCase();
  return (SUPPORTED_LOCALES as readonly string[]).includes(code)
    ? (code as SiteLocale)
    : "en";
}

export function translateUiLabel(text: string, lang: SiteLocale): string {
  if (lang === "en") return text;
  const dict = UI_TRANSLATIONS[lang];
  if (!dict) return text;
  if (dict[text]) return dict[text];
  if (text.startsWith("✓ ")) {
    const bare = text.slice(2).trim();
    if (dict[bare]) return `✓ ${dict[bare]}`;
  }
  return text;
}

export function getLocaleDictionary(lang: SiteLocale): Record<string, string> {
  if (lang === "en") return {};
  return UI_TRANSLATIONS[lang] || {};
}

export function prefixInternalHref(rawHref: string, lang: SiteLocale): string {
  if (lang === "en" || !rawHref) return rawHref;
  if (!rawHref.startsWith("/") || rawHref.startsWith("//")) return rawHref;
  if (
    /^\/(?:assets|scripts|uploads|admin|api|de|fr|es|it|zh|ar)(?:\/|$)/i.test(rawHref)
  ) {
    return rawHref;
  }
  return `/${lang}${rawHref === "/" ? "/" : rawHref}`;
}

const LOCALE_HREF_MAP: Record<string, string> = {
  en: "/",
  de: "/de/",
  fr: "/fr/",
  es: "/es/",
  it: "/it/",
  zh: "/zh/",
  ar: "/ar/",
};

export interface TranslateNodeOpts {
  isHome?: boolean;
  dbLexicon?: Record<string, string>;
  /** Page copy, used when the shared UI dictionary has no entry. */
  pageDict?: Record<string, string>;
}

function translateNodeText(text: string, lang: SiteLocale, opts: TranslateNodeOpts): string {
  const ui = translateUiLabel(text, lang);
  if (ui !== text) return ui;
  return opts.pageDict?.[text] || text;
}

export function localizeMarkupTree(
  node: MarkupNode,
  lang: SiteLocale,
  opts: TranslateNodeOpts = {},
  ctx: {
    inLocaleMenu?: boolean;
    inHero?: boolean;
    inLangButton?: boolean;
  } = {}
): MarkupNode {
  if (typeof node === "string") {
    if (lang === "en") return node;
    const trimmed = node.trim();
    if (!trimmed) return node;
    const translated = translateNodeText(trimmed, lang, opts);
    if (translated !== trimmed) {
      return node.replace(trimmed, () => translated);
    }
    return node;
  }

  const cls = String(node.attrs?.class || "");
  const id = String(node.attrs?.id || "");
  const isLocaleMenu = ctx.inLocaleMenu || id === "locale-menu";
  const isLangButton = ctx.inLangButton || cls.split(/\s+/).includes("language-button");
  const isHero =
    ctx.inHero ||
    cls.split(/\s+/).includes("hero") ||
    cls.split(/\s+/).includes("page-hero");

  // The "TourlyTransfer" logo is a brand name: translate only its small tagline
  if (cls.split(/\s+/).includes("wordmark")) {
    return {
      ...node,
      children: node.children.map((c) =>
        typeof c !== "string" && c.tag === "small" ? localizeMarkupTree(c, lang, opts, ctx) : c
      ),
    };
  }

  // Handle #locale-menu anchors: always normalize away external https://tourlytransfer.com/de/ URLs
  if (isLocaleMenu && node.tag === "a") {
    const aLang = (node.attrs?.lang || "en").toLowerCase();
    const targetHref = LOCALE_HREF_MAP[aLang] || "/";
    return {
      ...node,
      attrs: {
        ...node.attrs,
        href: targetHref,
        ...(aLang === lang ? { "aria-current": "page" } : {}),
      },
    };
  }

  // Update header language toggle button code ("EN" -> "DE", "FR", etc.)
  if (isLangButton && node.tag === "button") {
    return {
      ...node,
      children: [
        lang.toUpperCase(),
        ...node.children.filter((c) => typeof c !== "string"),
      ],
    };
  }

  // Home Hero DB-driven translation overrides (from MariaDB translations table)
  const db = opts.dbLexicon || {};
  if (lang !== "en" && opts.isHome && isHero) {
    if (node.tag === "h1" && db.hero_title) {
      return { ...node, children: [db.hero_title] };
    }
    if (node.tag === "p" && cls.includes("eyebrow") && db.badge_service) {
      return {
        ...node,
        children: [
          ...node.children.filter((c) => typeof c !== "string"),
          db.badge_service,
        ],
      };
    }
    if (
      node.tag === "p" &&
      !cls.includes("eyebrow") &&
      !cls.includes("trust") &&
      db.hero_subtitle &&
      node.children.some((c) => typeof c === "string" && c.trim().length > 40)
    ) {
      return { ...node, children: [db.hero_subtitle] };
    }
    if (node.tag === "a" && cls.includes("btn")) {
      const href = node.attrs?.href || "";
      if (href.includes("booking") && db.cta_book) {
        return {
          ...node,
          attrs: { ...node.attrs, href: prefixInternalHref(href, lang) },
          children: [db.cta_book],
        };
      }
      if (href.includes("fleet") && db.cta_fleet) {
        return {
          ...node,
          attrs: { ...node.attrs, href: prefixInternalHref(href, lang) },
          children: [db.cta_fleet],
        };
      }
    }
  }

  // Copy and localize attributes
  let nextAttrs = node.attrs;
  if (node.tag === "a" && node.attrs?.href && !isLocaleMenu) {
    const newHref = prefixInternalHref(node.attrs.href, lang);
    if (newHref !== node.attrs.href) {
      nextAttrs = { ...nextAttrs, href: newHref };
    }
  }
  if (lang !== "en" && nextAttrs) {
    for (const attrName of ["placeholder", "aria-label", "title", "alt"] as const) {
      const rawVal = nextAttrs[attrName]?.trim();
      if (!rawVal) continue;
      const transVal = translateNodeText(rawVal, lang, opts);
      if (transVal !== rawVal) {
        nextAttrs = { ...nextAttrs, [attrName]: transVal };
      }
    }
  }

  // Options without a value submit their text, so keep the English text as the value
  if (lang !== "en" && node.tag === "option" && node.attrs?.value === undefined) {
    const label = node.children.filter((c) => typeof c === "string").join("").trim();
    if (label) nextAttrs = { ...nextAttrs, value: label };
  }

  const nextChildren = node.children.map((ch) =>
    localizeMarkupTree(ch, lang, opts, {
      inLocaleMenu: isLocaleMenu,
      inHero: isHero,
      inLangButton: isLangButton,
    })
  );

  return {
    ...node,
    attrs: nextAttrs,
    children: nextChildren,
  };
}