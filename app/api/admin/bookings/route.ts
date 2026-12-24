import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import { getAllBookings, updateBookingStatus } from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("bookings");
  if ("response" in auth) return auth.response;
  const bookings = await getAllBookings();
  return NextResponse.json({ bookings });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiPermission("bookings");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    admin_notes?: string;
  };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "Booking ID and status are required." }, { status: 400 });
  }
  await updateBookingStatus(body.id, body.status, body.admin_notes || "");
  return NextResponse.json({ ok: true });
}
