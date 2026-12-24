import { AdminShell } from "@/components/admin/admin-shell";
import { UsersView } from "@/components/admin/users-view";
import { ADMIN_PERMISSIONS, ADMIN_ROLE_PRESETS, getAdminUsers } from "@/lib/admin-auth";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await requireAdminPage("users");
  const users = await getAdminUsers();
  const safeUsers = users.map(({ password_hash: _ph, ...rest }) => rest);
  return (
    <AdminShell user={session} title="Admin Users">
      <UsersView
        initialUsers={safeUsers}
        permissionsCatalog={ADMIN_PERMISSIONS}
        rolePresets={ADMIN_ROLE_PRESETS}
      />
    </AdminShell>
  );
}
