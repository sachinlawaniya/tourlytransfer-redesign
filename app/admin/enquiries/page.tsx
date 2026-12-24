import { AdminShell } from "@/components/admin/admin-shell";
import { EnquiriesView } from "@/components/admin/enquiries-view";
import { getAllEnquiries } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const session = await requireAdminPage("enquiries");
  const enquiries = await getAllEnquiries();
  return (
    <AdminShell user={session} title="Customer Enquiries">
      <EnquiriesView initialEnquiries={enquiries} />
    </AdminShell>
  );
}
