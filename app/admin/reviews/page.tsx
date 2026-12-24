import { AdminShell } from "@/components/admin/admin-shell";
import { ReviewsView } from "@/components/admin/reviews-view";
import { getReviewsData } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const session = await requireAdminPage("reviews");
  const data = await getReviewsData();
  return (
    <AdminShell user={session} title="Google Reviews">
      <ReviewsView initialConfig={data.config} initialItems={data.items} />
    </AdminShell>
  );
}
