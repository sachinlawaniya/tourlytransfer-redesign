import { NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import { getPortalTelemetry } from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("settings");
  if ("response" in auth) return auth.response;
  const telemetry = await getPortalTelemetry();
  return NextResponse.json({ telemetry });
}
