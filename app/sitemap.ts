import type { MetadataRoute } from "next";
import { routes } from "@/content/routes";
import { listPublishedPublicBlogs } from "@/lib/public-blogs";
import { SUPPORTED_LOCALES } from "@/lib/i18n-shared";
import { isTranslatedRoute, languageAlternates, localizedUrl } from "@/lib/locale-routes";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const coreEntries: MetadataRoute.Sitemap = Object.keys(routes)
    .filter((p) => !p.startsWith("/blog-") && p !== "/booking-success/")
    .flatMap((p) => {
      const languages = languageAlternates(p);
      return (isTranslatedRoute(p) ? SUPPORTED_LOCALES : (["en"] as const)).map((lang) => ({
        url: localizedUrl(p, lang),
        lastModified: now,
        changeFrequency: p === "/" ? ("weekly" as const) : ("monthly" as const),
        priority: p === "/" ? 1.0 : 0.8,
        ...(languages ? { alternates: { languages } } : {}),
      }));
    });

  const { blogs } = await listPublishedPublicBlogs();
  const blogEntries: MetadataRoute.Sitemap = blogs.map((b) => ({
    url: `https://tourlytransfer.com/${b.slug}.html/`,
    lastModified: b.date ? new Date(b.date) : now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...coreEntries, ...blogEntries];
}