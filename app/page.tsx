import type { Metadata } from "next";
import { TourPage } from "@/components/tour-page";
import { routes } from "@/content/routes";
import { buildMetadataForRoute, getPublicSeoForRoute } from "@/lib/public-seo";
import { getRequestLocale } from "@/lib/i18n";
import { getTranslationsData } from "@/lib/admin-data";
import { languageAlternates, localizedUrl } from "@/lib/locale-routes";
import { localizeSchemaJson, translatePageText } from "@/lib/page-translations";

export const dynamic = "force-dynamic";

const home = routes["/"];

export async function generateMetadata(): Promise<Metadata> {
  const [{ lang }, baseMeta] = await Promise.all([
    getRequestLocale(),
    buildMetadataForRoute("/"),
  ]);
  const languages = languageAlternates("/");
  if (lang === "en") {
    return { ...baseMeta, alternates: { ...baseMeta.alternates, languages } };
  }
  const dict = await getTranslationsData();
  const lx = dict[lang] || {};
  return {
    ...baseMeta,
    title: lx.meta_title || translatePageText(home.title, lang),
    description: lx.hero_subtitle || translatePageText(home.description, lang),
    alternates: { canonical: localizedUrl("/", lang), languages },
  };
}

export default async function Home() {
  const [seo, { lang }] = await Promise.all([getPublicSeoForRoute("/"), getRequestLocale()]);
  const schemaJson = localizeSchemaJson(seo?.schemaJson, lang);
  return (
    <>
      {schemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: schemaJson }}
        />
      )}
      <TourPage page={home} isHome />
    </>
  );
}