import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Markup } from "@/components/markup";
import { LegacyInteractions } from "@/components/legacy-interactions";
import { trees } from "@/content/routes";
import { getReviewsData } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Guest Reviews | TourlyTransfer Vienna",
  description:
    "Verified 5.0-rated traveller reviews for TourlyTransfer private airport transfers, chauffeur hire, and Austria day trips.",
};

export default async function ReviewsPage() {
  const { config, items } = await getReviewsData();
  const visible = items.filter(
    (r) =>
      ["PUBLISHED", "FEATURED"].includes(String(r.status || "").toUpperCase()) &&
      String(r.author || "").trim() &&
      String(r.content || "").trim()
  );

  return (
    <>
      <Markup tree={trees["35d7cdf31b1976ee0cd7"]} />
      <Markup tree={trees["38aeb547d855d427204c"]} />
      <main className="inner-main">
        <section
          className="page-hero "
          style={{ "--page-image": "url(/assets/hero.webp)" } as CSSProperties}
        >
          <div className="wrap page-hero-content">
            <div className="breadcrumbs">
              <a href="/">Home</a>
              <span>/</span>
              <span>Guest reviews</span>
            </div>
            <p className="eyebrow hero-eyebrow">
              <span></span>TRAVELLER EXPERIENCES
            </p>
            <h1>Every Journey, A Lasting Impression</h1>
            <p>
              From a warm welcome inside Vienna Airport arrivals to smooth door-to-door drives across
              Austria and Central Europe, read real feedback from TourlyTransfer passengers.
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
                Read Google Reviews
              </a>
              <a className="btn outline-white" href="/booking/">
                Book a transfer
              </a>
            </div>
          </div>
        </section>

        <section className="section inner-section ">
          <div className="wrap">
            <div className="page-facts">
              <div>
                <span>Google rating</span>
                <strong>{config.google_rating || 5.0} ★</strong>
              </div>
              <div>
                <span>Published reviews</span>
                <strong>{visible.length}</strong>
              </div>
              <div>
                <span>Google benchmark</span>
                <strong>{config.total_reviews || 90}+</strong>
              </div>
              <div>
                <span>Service area</span>
                <strong>Central Europe</strong>
              </div>
            </div>

            <div className="page-section-head">
              <span className="detail-card-kicker">VERIFIED FEEDBACK</span>
              <h2>All selected traveller reviews</h2>
              <p>Synced live with the TourlyTransfer reviews database.</p>
            </div>

            <div className="review-card-grid">
              {visible.map((rev) => {
                const starsCount = Math.max(1, Math.min(5, Number(rev.rating || 5)));
                const metaParts = [rev.country, rev.trip, rev.vehicle].filter(Boolean).join(" · ");
                return (
                  <article key={rev.id} className="review-card">
                    <div className="stars">{"★".repeat(starsCount)}</div>
                    <p>“{rev.content}”</p>
                    <h3 style={{ fontSize: 19, margin: "10px 0 4px" }}>{rev.author}</h3>
                    {metaParts && <span>{metaParts}</span>}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="inner-cta">
          <div className="wrap">
            <div>
              <h2>Ready for your Vienna transfer?</h2>
              <p>Reserve a Mercedes-Benz vehicle and dedicated chauffeur at a confirmed fixed rate.</p>
            </div>
            <a className="btn gold" href="/booking/">
              Book your transfer
            </a>
          </div>
        </section>
      </main>
      <Markup tree={trees["1642ad044cef9d114ceb"]} />
      <LegacyInteractions scripts={["site.js"]} />
    </>
  );
}
