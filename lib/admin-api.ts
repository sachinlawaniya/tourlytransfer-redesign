import { NextResponse } from "next/server";
import { getAdminSession, hasAdminPermission, type AdminSession } from "./admin-auth";

export async function requireApiPermission(
  perm: string
): Promise<{ session: AdminSession } | { response: NextResponse }> {
  const session = await getAdminSession();
  if (!session) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (!hasAdminPermission(session, perm)) {
    return { response: NextResponse.json({ error: "Forbidden: insufficient permissions" }, { status: 403 }) };
  }
  return { session };
}
