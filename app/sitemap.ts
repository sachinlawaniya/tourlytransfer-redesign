import type { MetadataRoute } from "next";
import { routes } from "@/content/routes";
import { listPublishedPublicBlogs } from "@/lib/public-blogs";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://tourlytransfer.com";
  const now = new Date();

  const coreEntries: MetadataRoute.Sitemap = Object.keys(routes)
    .filter((p) => !p.startsWith("/blog-") && p !== "/booking-success/")
    .map((p) => ({
      url: p === "/" ? `${baseUrl}/` : `${baseUrl}${p}`,
      lastModified: now,
      changeFrequency: p === "/" ? "weekly" : "monthly",
      priority: p === "/" ? 1.0 : 0.8,
    }));

  const { blogs } = await listPublishedPublicBlogs();
  const blogEntries: MetadataRoute.Sitemap = blogs.map((b) => ({
    url: `${baseUrl}/${b.slug}.html/`,
    lastModified: b.date ? new Date(b.date) : now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...coreEntries, ...blogEntries];
}
