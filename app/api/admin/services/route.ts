import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import { deleteServiceItem, getServicesData, saveServiceItem, type ServiceItem } from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("services");
  if ("response" in auth) return auth.response;
  const services = await getServicesData();
  return NextResponse.json({ services });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("services");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as Partial<ServiceItem>;
  if (!body.name) return NextResponse.json({ error: "Service name required." }, { status: 400 });
  const services = await saveServiceItem({
    id: body.id || "",
    name: body.name,
    slug: body.slug || "",
    category: body.category || "AIRPORT",
    base_price: body.base_price || "",
    pricing_type: body.pricing_type || "",
    summary: body.summary || "",
    inclusions: Array.isArray(body.inclusions) ? body.inclusions : [],
    status: body.status || "PUBLISHED",
  });
  return NextResponse.json({ ok: true, services });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiPermission("services");
  if ("response" in auth) return auth.response;
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Service ID required." }, { status: 400 });
  await deleteServiceItem(id);
  return NextResponse.json({ ok: true });
}
