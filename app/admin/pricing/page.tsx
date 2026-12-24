import { AdminShell } from "@/components/admin/admin-shell";
import { PricingView } from "@/components/admin/pricing-view";
import { getPricingRoutes } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const session = await requireAdminPage("pricing");
  const routes = await getPricingRoutes();
  return (
    <AdminShell user={session} title="Day Trips & Pricing">
      <PricingView initialRoutes={routes} />
    </AdminShell>
  );
}
