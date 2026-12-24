import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import { deleteFleetVehicle, getFleetData, saveFleetVehicle, type FleetItem } from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("fleet");
  if ("response" in auth) return auth.response;
  const fleet = await getFleetData();
  return NextResponse.json({ fleet });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("fleet");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as Partial<FleetItem>;
  if (!body.name) {
    return NextResponse.json({ error: "Vehicle name is required." }, { status: 400 });
  }
  const fleet = await saveFleetVehicle({
    id: body.id || "",
    name: body.name,
    category: body.category || "SEDANS",
    badge: body.badge || "",
    passengers: Number(body.passengers ?? 3),
    luggage: Number(body.luggage ?? 2),
    image: body.image || "assets/s-class.webp",
    description: body.description || "",
    features: Array.isArray(body.features) ? body.features : [],
    status: body.status || "ACTIVE",
  });
  return NextResponse.json({ ok: true, fleet });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiPermission("fleet");
  if ("response" in auth) return auth.response;
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Vehicle ID required." }, { status: 400 });
  await deleteFleetVehicle(id);
  return NextResponse.json({ ok: true });
}
