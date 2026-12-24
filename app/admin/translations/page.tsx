import { AdminShell } from "@/components/admin/admin-shell";
import { TranslationsView } from "@/components/admin/translations-view";
import { getTranslationsData, TRANSLATION_LANGUAGES } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminTranslationsPage() {
  const session = await requireAdminPage("translations");
  const dict = await getTranslationsData();
  return (
    <AdminShell user={session} title="Translations">
      <TranslationsView languages={TRANSLATION_LANGUAGES} initialDict={dict} />
    </AdminShell>
  );
}
