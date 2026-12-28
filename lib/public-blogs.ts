import fs from "node:fs";
import path from "node:path";
import { getDbPool } from "@/lib/db";
import { getBlogDetails, listAllBlogs } from "@/lib/admin-data";

export interface PublicBlogSummary {
  slug: string;
  title: string;
  category: string;
  read_time: string;
  image: string;
  image_alt: string;
  author: string;
  date: string;
  meta_desc: string;
}

export interface PublicBlogPost extends PublicBlogSummary {
  meta_title: string;
  content: string;
  schema_json: string;
}

const FALLBACK_IMAGES = [
  "/assets/hero.webp",
  "/assets/city.webp",
  "/assets/e-class.webp",
  "/assets/s-class.webp",
  "/assets/v-class.webp",
  "/assets/cinematic-front.webp",
  "/assets/cinematic-rear.webp",
];

export function decodeHtmlEntities(input: string): string {
  return String(input || "")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&middot;/gi, "·")
    .replace(/&ndash;/gi, "–")
    .replace(/\s*(?:&mdash;|&#8212;|\u2014)\s*/gi, ": ")
    .replace(/&euro;/gi, "€")
    .replace(/&nbsp;/gi, " ");
}

export function resolveBlogCoverImage(
  rawImage: string | undefined,
  category: string,
  index = 0
): string {
  const cleaned = String(rawImage || "").trim().replace(/^\/+/, "");
  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }
  if (cleaned) {
    const publicFile = path.join(process.cwd(), "public", cleaned);
    if (fs.existsSync(publicFile)) {
      return `/${cleaned}`;
    }
  }
  const catLower = category.toLowerCase();
  if (catLower.includes("airport")) return "/assets/s-class.webp";
  if (catLower.includes("chauffeur")) return "/assets/e-class.webp";
  if (catLower.includes("event")) return "/assets/v-class.webp";
  return FALLBACK_IMAGES[Math.abs(index) % FALLBACK_IMAGES.length];
}

function stripTagStylesAndAttrs(fragment: string): string {
  return fragment
    .replace(/\sstyle\s*=\s*(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/\s(?:width|height|valign|align|bgcolor|border|cellpadding|cellspacing|data-path-to-node)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

function normalizeBlogTables(html: string): string {
  return html.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_full, innerRaw: string) => {
    let inner = innerRaw.replace(/<colgroup\b[^>]*>[\s\S]*?<\/colgroup>/gi, "");
    inner = stripTagStylesAndAttrs(inner);

    const hasThead = /<thead\b/i.test(inner);
    if (hasThead) {
      inner = inner.replace(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i, (_t, thInner: string) => {
        const promoted = thInner
          .replace(/<td(\b[^>]*)>/gi, "<th$1>")
          .replace(/<\/td>/gi, "</th>");
        return `<thead>${promoted}</thead>`;
      });
    } else {
      const strippedWrapper = inner.replace(/<\/?tbody\b[^>]*>/gi, "");
      const firstRowMatch = strippedWrapper.match(/^\s*(<tr\b[^>]*>[\s\S]*?<\/tr>)([\s\S]*)$/i);
      if (firstRowMatch) {
        const headRow = firstRowMatch[1]
          .replace(/<td(\b[^>]*)>/gi, "<th$1>")
          .replace(/<\/td>/gi, "</th>");
        const restRows = firstRowMatch[2].trim();
        inner = `<thead>${headRow}</thead>${restRows ? `<tbody>${restRows}</tbody>` : ""}`;
      }
    }

    return `<div class="blog-table-scroll"><table>${inner}</table></div>`;
  });
}

export function sanitizeBlogHtml(html: string): string {
  const cleaned = String(html || "")
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/href\s*=\s*(["'])\s*javascript:[^"']*\1/gi, 'href="#"')
    .replace(/^(?:\s*<(?:h1|p)[^>]*>\s*(?:<br\s*\/?>|\s|&nbsp;)*<\/(?:h1|p)>\s*)+/i, "")
    .replace(/\s*(?:&mdash;|&#8212;|\u2014)\s*/gi, ", ")
    .trim();

  return normalizeBlogTables(cleaned);
}

export function parseValidJsonLd(raw: string | undefined): string | null {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return JSON.stringify(parsed);
  } catch {
    return null;
  }
}

export async function listPublishedPublicBlogs(): Promise<{
  blogs: PublicBlogSummary[];
  categories: string[];
  dbOnline: boolean;
}> {
  const dbOnline = (await getDbPool()) !== null;
  const all = await listAllBlogs();
  const published = all
    .filter((b) => String(b.status || "PUBLISHED").toUpperCase() === "PUBLISHED")
    .map((b, idx) => {
      const category = decodeHtmlEntities(b.category || "Travel Guides").trim() || "Travel Guides";
      const title = decodeHtmlEntities(b.title);
      return {
        slug: b.slug.startsWith("blog-") ? b.slug : `blog-${b.slug}`,
        title,
        category,
        read_time: decodeHtmlEntities(b.read_time || "5 min read"),
        image: resolveBlogCoverImage(b.image, category, idx),
        image_alt: decodeHtmlEntities(b.image_alt || title),
        author: decodeHtmlEntities(b.author || "TourlyTransfer Concierge"),
        date: b.date || "",
        meta_desc: decodeHtmlEntities(b.meta_desc || ""),
      };
    });

  const categories = Array.from(new Set(published.map((b) => b.category)));
  return { blogs: published, categories, dbOnline };
}

export async function getRelatedPublicBlogs(
  currentSlug: string,
  category: string,
  limit = 5
): Promise<PublicBlogSummary[]> {
  const { blogs } = await listPublishedPublicBlogs();
  const normalizedSlug = currentSlug.replace(/^blog-/, "").replace(/\.html$/, "");
  const catLower = category.trim().toLowerCase();
  const others = blogs.filter(
    (b) => b.slug.replace(/^blog-/, "").replace(/\.html$/, "") !== normalizedSlug
  );
  const sameCategory = others.filter((b) => b.category.toLowerCase() === catLower);
  const rest = others.filter((b) => b.category.toLowerCase() !== catLower);
  return [...sameCategory, ...rest].slice(0, limit);
}

export async function getPublishedPublicBlog(slugOrPath: string): Promise<{
  post: PublicBlogPost | null;
  dbOnline: boolean;
}> {
  const dbOnline = (await getDbPool()) !== null;
  if (!dbOnline) {
    return { post: null, dbOnline: false };
  }
  const detail = await getBlogDetails(slugOrPath);
  if (!detail || String(detail.status || "").toUpperCase() !== "PUBLISHED") {
    return { post: null, dbOnline: true };
  }
  const category = decodeHtmlEntities(detail.category || "Travel Guides").trim() || "Travel Guides";
  const title = decodeHtmlEntities(detail.title);
  return {
    dbOnline: true,
    post: {
      slug: detail.slug.startsWith("blog-") ? detail.slug : `blog-${detail.slug}`,
      title,
      meta_title: decodeHtmlEntities(detail.meta_title || `${title} | TourlyTransfer`),
      meta_desc: decodeHtmlEntities(detail.meta_desc || ""),
      category,
      read_time: decodeHtmlEntities(detail.read_time || "5 min read"),
      image: resolveBlogCoverImage(detail.image, category, detail.id || 0),
      image_alt: decodeHtmlEntities(detail.image_alt || title),
      author: decodeHtmlEntities(detail.author || "TourlyTransfer Concierge"),
      date: detail.date || "",
      content: sanitizeBlogHtml(detail.content || ""),
      schema_json: detail.schema_json || "",
    },
  };
}
