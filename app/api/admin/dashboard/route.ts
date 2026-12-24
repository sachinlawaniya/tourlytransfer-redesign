import { NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import { getBookingStats } from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("dashboard");
  if ("response" in auth) return auth.response;
  const stats = await getBookingStats();
  return NextResponse.json(stats);
}
