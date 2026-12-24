import { AdminShell } from "@/components/admin/admin-shell";
import { BookingsView } from "@/components/admin/bookings-view";
import { getAllBookings } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const session = await requireAdminPage("bookings");
  const bookings = await getAllBookings();
  return (
    <AdminShell user={session} title="Bookings Manager">
      <BookingsView initialBookings={bookings} />
    </AdminShell>
  );
}
