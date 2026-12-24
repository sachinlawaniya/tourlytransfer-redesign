import { AdminShell } from "@/components/admin/admin-shell";
import { ServicesView } from "@/components/admin/services-view";
import { getServicesData } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const session = await requireAdminPage("services");
  const services = await getServicesData();
  return (
    <AdminShell user={session} title="Services">
      <ServicesView initialServices={services} />
    </AdminShell>
  );
}
