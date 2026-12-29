import type { Metadata } from "next";
import { TourPage } from "@/components/tour-page";
import { routes } from "@/content/routes";
import { buildMetadataForRoute, getPublicSeoForRoute } from "@/lib/public-seo";
import { getRequestLocale } from "@/lib/i18n";
import { getTranslationsData } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

const home = routes["/"];

export async function generateMetadata(): Promise<Metadata> {
  const [{ lang }, baseMeta] = await Promise.all([
    getRequestLocale(),
    buildMetadataForRoute("/"),
  ]);
  if (lang === "en") return baseMeta;
  const dict = await getTranslationsData();
  const lx = dict[lang] || {};
  return {
    ...baseMeta,
    title: lx.meta_title || baseMeta.title,
    description: lx.hero_subtitle || baseMeta.description,
    alternates: { canonical: `https://tourlytransfer.com/${lang}/` },
  };
}

export default async function Home() {
  const seo = await getPublicSeoForRoute("/");
  return (
    <>
      {seo?.schemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: seo.schemaJson }}
        />
      )}
      <TourPage page={home} isHome />
    </>
  );
}
