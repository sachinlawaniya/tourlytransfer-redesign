import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Markup } from "@/components/markup";
import { LegacyInteractions } from "@/components/legacy-interactions";
import { routes, trees } from "@/content/routes";
import { getReviewsData } from "@/lib/admin-data";
import { buildMetadataForRoute, getPublicSeoForRoute } from "@/lib/public-seo";
import { getRequestLocale, localizeMarkupTree, prefixInternalHref } from "@/lib/i18n";
import { languageAlternates, localizedUrl } from "@/lib/locale-routes";
import { getPageDictionary, localizeSchemaJson, translatePageText } from "@/lib/page-translations";
import { translateReviewContent } from "@/lib/review-translations";
import "@/components/google-reviews.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [{ lang }, baseMeta] = await Promise.all([
    getRequestLocale(),
    buildMetadataForRoute("/reviews/"),
  ]);
  const languages = languageAlternates("/reviews/");
  if (lang === "en") {
    return { ...baseMeta, alternates: { ...baseMeta.alternates, languages } };
  }
  const page = routes["/reviews/"];
  return {
    ...baseMeta,
    title: translatePageText(page.title, lang),
    description: translatePageText(page.description, lang),
    alternates: { canonical: localizedUrl("/reviews/", lang), languages },
  };
}

const EXCLUDED_SEEDED_REVIEWS = new Set(["rev-1", "rev-2", "rev-3", "rev-4", "rev-5"]);

export default async function ReviewsPage() {
  const [{ config, items }, seo, { lang }] = await Promise.all([
    getReviewsData(),
    getPublicSeoForRoute("/reviews/"),
    getRequestLocale(),
  ]);
  const visible = items.filter(
    (r) =>
      !EXCLUDED_SEEDED_REVIEWS.has(r.id) &&
      ["PUBLISHED", "FEATURED"].includes(String(r.status || "").toUpperCase()) &&
      String(r.author || "").trim() &&
      String(r.content || "").trim()
  );

  const pageDict = getPageDictionary(lang);
  const schemaJson = localizeSchemaJson(seo?.schemaJson, lang);

  return (
    <>
      {schemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: schemaJson }}
        />
      )}
      <Markup tree={localizeMarkupTree(trees["35d7cdf31b1976ee0cd7"], lang, { pageDict })} />
      <Markup tree={localizeMarkupTree(trees["38aeb547d855d427204c"], lang, { pageDict })} />
      <main className="inner-main">
        <section
          className="page-hero "
          style={{ "--page-image": "url(/assets/hero.webp)" } as CSSProperties}
        >
          <div className="wrap page-hero-content">
            <div className="breadcrumbs">
              <a href={prefixInternalHref("/", lang)}>{translatePageText("Home", lang)}</a>
              <span>/</span>
              <span>{translatePageText("Reviews", lang)}</span>
            </div>
            <p className="eyebrow hero-eyebrow">
              <span></span>{translatePageText("TRAVELLER EXPERIENCES", lang)}
            </p>
            <h1>{translatePageText("Every Journey, A Lasting Impression", lang)}</h1>
            <p>
              {translatePageText(
                "From a warm welcome inside Vienna Airport arrivals to smooth door-to-door drives across Austria and Central Europe, read real feedback from TourlyTransfer passengers.",
                lang
              )}
            </p>
            <div className="page-hero-actions">
              <a
                className="btn gold"
                href={
                  config.google_maps_url ||
                  "https://search.google.com/local/reviews?placeid=ChIJN1Nh9ywHbUcREWzoYFhzXNA"
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                {translatePageText("Read Google Reviews", lang)}
              </a>
              <a className="btn outline-white" href={prefixInternalHref("/booking/", lang)}>
                {translatePageText("Book a transfer", lang)}
              </a>
            </div>
          </div>
        </section>

        <section className="section inner-section ">
          <div className="wrap">
            <div className="page-facts">
              <div>
                <span>{translatePageText("Google rating", lang)}</span>
                <strong>5.0 ★</strong>
              </div>
              <div>
                <span>{translatePageText("Published reviews", lang)}</span>
                <strong>{visible.length}</strong>
              </div>
              <div>
                <span>{translatePageText("Google reviews", lang)}</span>
                <strong>100+</strong>
              </div>
              <div>
                <span>{translatePageText("Service area", lang)}</span>
                <strong>{translatePageText("Central Europe", lang)}</strong>
              </div>
            </div>

            <div className="page-section-head">
              <span className="detail-card-kicker">{translatePageText("VERIFIED FEEDBACK", lang)}</span>
              <h2>{translatePageText("All traveller reviews", lang)}</h2>
              <p>{translatePageText("Synced live with the TourlyTransfer reviews database.", lang)}</p>
            </div>

            <div className="review-card-grid">
              {visible.map((rev, idx) => {
                const starsCount = Math.max(1, Math.min(5, Number(rev.rating || 5)));
                const isTranslated = /\(translated\)/i.test(rev.author);
                const initial = rev.author.trim().charAt(0).toUpperCase() || "T";
                const colors = ["#1a73e8", "#0f9d58", "#e37400", "#9334e6", "#d93025", "#00897b"];
                const avatarBg = colors[idx % colors.length];
                const metaParts = [rev.country, rev.trip, rev.vehicle].filter(Boolean).join(" · ");
                return (
                  <article key={rev.id} className="review-card gr-page-card">
                    <div className="gr-card-top">
                      <div
                        className="gr-avatar"
                        style={{ backgroundColor: avatarBg }}
                        aria-hidden="true"
                      >
                        {initial}
                      </div>
                      <div className="gr-author-wrap">
                        <div className="gr-author-row">
                          <strong>{rev.author}</strong>
                          <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                            <circle cx="12" cy="12" r="10" fill="#1a73e8" />
                            <path d="M9.5 15.3L6.4 12.2l1.4-1.4 1.7 1.7 4.7-4.7 1.4 1.4-6.1 6.1z" fill="#ffffff" />
                          </svg>
                        </div>
                        <small>
                          {isTranslated
                            ? translatePageText("Translated by Google", lang)
                            : translatePageText("Verified Google Review", lang)}
                        </small>
                      </div>
                      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" style={{ flexShrink: 0 }}>
                        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.2l6.8-6.8C35.8 2.2 30.2 0 24 0 14.7 0 6.7 5.4 2.9 13.3l7.9 6.1C12.6 13.1 17.9 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8C43.5 37.5 46.5 31.4 46.5 24.5z" />
                        <path fill="#FBBC05" d="M10.8 28.6A14.4 14.4 0 0 1 9.5 24c0-1.6.3-3.2.8-4.6l-7.9-6.1A23.9 23.9 0 0 0 0 24c0 3.9.9 7.5 2.5 10.8l8.3-6.2z" />
                        <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.5-5.8c-2 1.4-4.6 2.2-7.7 2.2-6.1 0-11.3-3.6-13.2-9l-8.3 6.2C6.7 42.6 14.7 48 24 48z" />
                      </svg>
                    </div>
                    <div className="gr-stars-svg-row" aria-label={`${starsCount} ${translatePageText("out of 5 stars", lang)}`}>
                      {Array.from({ length: starsCount }, (_, i) => (
                        <svg key={i} width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                          <path fill="#FBBC04" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                        </svg>
                      ))}
                    </div>
                    <p>“{translateReviewContent(rev.id, rev.content, lang)}”</p>
                    <div className="gr-card-footer">
                      <span>{metaParts || translatePageText("TourlyTransfer Chauffeur Service", lang)}</span>
                      <span>Google</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="inner-cta">
          <div className="wrap">
            <div>
              <h2>{translatePageText("Ready for your Vienna transfer?", lang)}</h2>
              <p>{translatePageText("Reserve a Mercedes-Benz vehicle and dedicated chauffeur at a confirmed fixed rate.", lang)}</p>
            </div>
            <a className="btn gold" href={prefixInternalHref("/booking/", lang)}>
              {translatePageText("Book your transfer", lang)}
            </a>
          </div>
        </section>
      </main>
      <Markup tree={localizeMarkupTree(trees["1642ad044cef9d114ceb"], lang, { pageDict })} />
      <LegacyInteractions scripts={["site.js"]} />
    </>
  );
}