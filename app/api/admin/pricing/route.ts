import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import {
  deletePricingRoute,
  getPricingRoutes,
  savePricingRoute,
  type PricingRouteItem,
} from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("pricing");
  if ("response" in auth) return auth.response;
  const routes = await getPricingRoutes();
  return NextResponse.json({ routes });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("pricing");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as Partial<PricingRouteItem>;
  if (!body.route) return NextResponse.json({ error: "Route name required." }, { status: 400 });
  const routes = await savePricingRoute({
    id: body.id,
    route: body.route,
    dist: body.dist || "",
    time: body.time || "",
    sedan: body.sedan || "",
    van: body.van || "",
    country: body.country || "AT",
  });
  return NextResponse.json({ ok: true, routes });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiPermission("pricing");
  if ("response" in auth) return auth.response;
  const id = Number(req.nextUrl.searchParams.get("id") || 0);
  if (!id) return NextResponse.json({ error: "Route ID required." }, { status: 400 });
  await deletePricingRoute(id);
  return NextResponse.json({ ok: true });
}
