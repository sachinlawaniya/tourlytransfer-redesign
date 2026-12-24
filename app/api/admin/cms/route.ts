import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import { getCmsPageFields, listCmsPages, updateCmsPage } from "@/lib/admin-data";

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission("cms");
  if ("response" in auth) return auth.response;
  const route = req.nextUrl.searchParams.get("route");
  const pages = listCmsPages();
  const targetRoute = route || "/";
  const detail = getCmsPageFields(targetRoute);
  return NextResponse.json({ pages, detail });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("cms");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as {
    route?: string;
    title?: string;
    description?: string;
    updates?: Array<{ fragmentId: string; path: number[]; text: string }>;
  };
  if (!body.route || !body.title) {
    return NextResponse.json({ error: "Route and title are required." }, { status: 400 });
  }
  const ok = updateCmsPage(body.route, body.title, body.description || "", body.updates || []);
  if (!ok) return NextResponse.json({ error: "Page not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
