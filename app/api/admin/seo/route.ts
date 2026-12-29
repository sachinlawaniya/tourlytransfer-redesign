import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import { getSeoRoutes, saveSeoRoute, type SeoRouteItem } from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("seo");
  if ("response" in auth) return auth.response;
  const routes = await getSeoRoutes();
  return NextResponse.json({ routes });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("seo");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as Partial<SeoRouteItem>;
  if (!body.path || !body.title) {
    return NextResponse.json({ error: "Route path and title required." }, { status: 400 });
  }
  const rawSchema = String(body.schema_json || "").trim();
  if (rawSchema) {
    try {
      JSON.parse(rawSchema);
    } catch {
      return NextResponse.json({ error: "Schema JSON-LD must be valid JSON." }, { status: 400 });
    }
  }
  const routes = await saveSeoRoute({
    path: body.path,
    name: body.name || body.path,
    title: body.title,
    desc: body.desc || "",
    canonical: body.canonical || "",
    schema_json: rawSchema,
  });
  return NextResponse.json({ ok: true, routes });
}
