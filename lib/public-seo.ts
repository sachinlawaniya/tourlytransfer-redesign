import type { Metadata } from "next";
import { getSeoRoutes, type SeoRouteItem } from "@/lib/admin-data";
import { routes } from "@/content/routes";

export interface PublicSeoData {
  path: string;
  title: string;
  description: string;
  canonical: string;
  schemaJson: string | null;
}

export function normalizeSeoRoutePath(rawPath: string): string {
  const cleaned = String(rawPath || "/").trim();
  if (!cleaned || cleaned === "/") return "/";
  const noHtml = cleaned.replace(/\.html$/i, "");
  const withLead = noHtml.startsWith("/") ? noHtml : `/${noHtml}`;
  return withLead.endsWith("/") ? withLead : `${withLead}/`;
}

export function sanitizeJsonLdForScript(raw: string | undefined | null): string | null {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return JSON.stringify(parsed).replace(/</g, "\\u003c");
  } catch {
    return null;
  }
}

export async function getPublicSeoForRoute(rawPath: string): Promise<PublicSeoData | null> {
  const normalized = normalizeSeoRoutePath(rawPath);
  const seoList = await getSeoRoutes();

  const match: SeoRouteItem | undefined = seoList.find((item) => {
    const itemNorm = normalizeSeoRoutePath(item.path);
    return itemNorm === normalized || item.path === rawPath;
  });

  const staticPage = routes[normalized as keyof typeof routes];
  if (!match && !staticPage) return null;

  const title = (match?.title || staticPage?.title || "").trim();
  const description = (match?.desc || staticPage?.description || "").trim();
  const canonical =
    (match?.canonical || "").trim() || `https://tourlytransfer.com${normalized}`;
  const schemaJson = sanitizeJsonLdForScript(match?.schema_json);

  return {
    path: normalized,
    title,
    description,
    canonical,
    schemaJson,
  };
}

export async function buildMetadataForRoute(rawPath: string): Promise<Metadata> {
  const seo = await getPublicSeoForRoute(rawPath);
  if (!seo) return {};
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: seo.canonical },
  };
}
