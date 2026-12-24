import { AdminShell } from "@/components/admin/admin-shell";
import { MediaView } from "@/components/admin/media-view";
import { listMediaAssets } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const session = await requireAdminPage("media");
  const items = listMediaAssets();
  return (
    <AdminShell user={session} title="Media Library">
      <MediaView initialItems={items} />
    </AdminShell>
  );
}
