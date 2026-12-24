import { AdminShell } from "@/components/admin/admin-shell";
import { SeoView } from "@/components/admin/seo-view";
import { getSeoRoutes } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminSeoPage() {
  const session = await requireAdminPage("seo");
  const routes = await getSeoRoutes();
  return (
    <AdminShell user={session} title="SEO & Sitemap">
      <SeoView initialRoutes={routes} />
    </AdminShell>
  );
}
