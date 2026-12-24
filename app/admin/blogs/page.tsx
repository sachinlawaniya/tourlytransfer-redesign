import { AdminShell } from "@/components/admin/admin-shell";
import { BlogsView } from "@/components/admin/blogs-view";
import { listAllBlogs } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminBlogsPage() {
  const session = await requireAdminPage("blogs");
  const blogs = await listAllBlogs();
  return (
    <AdminShell user={session} title="Blog CMS">
      <BlogsView initialBlogs={blogs} />
    </AdminShell>
  );
}
