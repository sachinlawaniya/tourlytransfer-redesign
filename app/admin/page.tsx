import { redirect } from "next/navigation";
import { firstPermittedAdminRoute, getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login/");
  }
  redirect(`${firstPermittedAdminRoute(session)}/`);
}
