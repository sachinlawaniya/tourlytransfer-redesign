import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Markup } from "@/components/markup";
import { LegacyInteractions } from "@/components/legacy-interactions";
import { BlogDirectoryClient } from "@/components/blog-directory-client";
import { GoogleReviewsSection } from "@/components/google-reviews-section";
import { trees } from "@/content/routes";
import { listPublishedPublicBlogs } from "@/lib/public-blogs";
import { buildMetadataForRoute, getPublicSeoForRoute } from "@/lib/public-seo";
import { getRequestLocale, localizeMarkupTree, prefixInternalHref, translateUiLabel } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [{ lang }, baseMeta] = await Promise.all([
    getRequestLocale(),
    buildMetadataForRoute("/blog/"),
  ]);
  return lang === "en"
    ? baseMeta
    : { ...baseMeta, alternates: { canonical: `https://tourlytransfer.com/${lang}/blog/` } };
}

export default async function BlogIndexPage() {
  const [{ blogs, categories }, seo, { lang }] = await Promise.all([
    listPublishedPublicBlogs(),
    getPublicSeoForRoute("/blog/"),
    getRequestLocale(),
  ]);

  return (
    <>
      {seo?.schemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: seo.schemaJson }}
        />
      )}
      <Markup tree={localizeMarkupTree(trees["35d7cdf31b1976ee0cd7"], lang)} />
      <Markup tree={localizeMarkupTree(trees["38aeb547d855d427204c"], lang)} />
      <main className="inner-main">
        <section
          className="page-hero "
          style={{ "--page-image": "url(/assets/city.webp)" } as CSSProperties}
        >
          <div className="wrap page-hero-content">
            <div className="breadcrumbs">
              <a href={prefixInternalHref("/", lang)}>{translateUiLabel("Home", lang)}</a>
              <span>/</span>
              <span>Vienna travel guides &amp; chauffeur insights</span>
            </div>
            <p className="eyebrow hero-eyebrow">
              <span></span>TRAVEL JOURNAL
            </p>
            <h1>Vienna travel guides &amp; chauffeur insights</h1>
            <p>
              Practical route guides, airport transfer comparisons, and private day-trip tips across
              Austria and Central Europe.
            </p>
            <div className="page-hero-actions">
              <a className="btn gold" href={prefixInternalHref("/booking/", lang)}>
                {translateUiLabel("Book your transfer", lang)}
              </a>
              <a className="btn outline-white" href={prefixInternalHref("/contact/", lang)}>
                {translateUiLabel("Custom tour enquiry", lang)}
              </a>
            </div>
          </div>
        </section>

        <section className="section inner-section ">
          <div className="wrap">
            <div className="page-section-head">
              <h2>Explore the travel journal</h2>
              <p>
                {blogs.length} published guide{blogs.length === 1 ? "" : "s"}. Search by
                destination, airport, or travel topic.
              </p>
            </div>

            <BlogDirectoryClient blogs={blogs} categories={categories} lang={lang} />
          </div>
        </section>
      </main>
      <GoogleReviewsSection />
      <Markup tree={localizeMarkupTree(trees["1642ad044cef9d114ceb"], lang)} />
      <LegacyInteractions scripts={["site.js"]} />
    </>
  );
}
