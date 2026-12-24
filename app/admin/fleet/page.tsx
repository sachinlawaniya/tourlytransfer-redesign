import { AdminShell } from "@/components/admin/admin-shell";
import { FleetView } from "@/components/admin/fleet-view";
import { getFleetData } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminFleetPage() {
  const session = await requireAdminPage("fleet");
  const fleet = await getFleetData();
  return (
    <AdminShell user={session} title="Fleet Management">
      <FleetView initialFleet={fleet} />
    </AdminShell>
  );
}
