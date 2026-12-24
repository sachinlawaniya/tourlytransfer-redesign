import { redirect } from "next/navigation";
import { getAdminSession, hasAdminPermission, type AdminSession } from "./admin-auth";

export async function requireAdminPage(perm: string): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login/");
  }
  if (!hasAdminPermission(session, perm)) {
    redirect("/admin/dashboard/");
  }
  return session;
}
