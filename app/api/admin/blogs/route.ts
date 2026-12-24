import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import {
  deleteBlogArticle,
  getBlogDetails,
  listAllBlogs,
  saveBlogArticle,
  type BlogPostItem,
} from "@/lib/admin-data";

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission("blogs");
  if ("response" in auth) return auth.response;
  const slug = req.nextUrl.searchParams.get("slug");
  if (slug) {
    const blog = await getBlogDetails(slug);
    if (!blog) return NextResponse.json({ error: "Blog article not found." }, { status: 404 });
    return NextResponse.json({ blog });
  }
  const blogs = await listAllBlogs();
  return NextResponse.json({ blogs });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("blogs");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as Partial<BlogPostItem>;
  const result = await saveBlogArticle({
    slug: body.slug || "",
    title: body.title || "",
    meta_title: body.meta_title || "",
    meta_desc: body.meta_desc || "",
    focus_keyword: body.focus_keyword || "",
    category: body.category || "Travel Guides",
    read_time: body.read_time || "5 min read",
    image: body.image || "assets/hero.webp",
    image_alt: body.image_alt || body.title || "",
    author: body.author || "TourlyTransfer Concierge",
    date: body.date || new Date().toISOString().slice(0, 10),
    status: body.status || "PUBLISHED",
    content: body.content || "",
    schema_json: body.schema_json || "",
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, slug: result.slug });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiPermission("blogs");
  if ("response" in auth) return auth.response;
  const slug = req.nextUrl.searchParams.get("slug") || "";
  if (!slug) return NextResponse.json({ error: "Slug required." }, { status: 400 });
  await deleteBlogArticle(slug);
  return NextResponse.json({ ok: true });
}
