import type { Metadata } from "next";
import { TourPage } from "@/components/tour-page";
import { routes } from "@/content/routes";
import { buildMetadataForRoute, getPublicSeoForRoute } from "@/lib/public-seo";

export const dynamic = "force-dynamic";

const home = routes["/"];

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataForRoute("/");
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
      <TourPage page={home} />
    </>
  );
}
