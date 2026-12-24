import { AdminShell } from "@/components/admin/admin-shell";
import { CmsView } from "@/components/admin/cms-view";
import { getCmsPageFields, listCmsPages } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminCmsPage() {
  const session = await requireAdminPage("cms");
  const pages = listCmsPages();
  const detail = getCmsPageFields("/");
  return (
    <AdminShell user={session} title="Website Content">
      <CmsView pages={pages} initialDetail={detail} />
    </AdminShell>
  );
}
