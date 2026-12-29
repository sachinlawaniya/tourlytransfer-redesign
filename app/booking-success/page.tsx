import { Suspense } from "react";
import type { Metadata } from "next";
import { Markup } from "@/components/markup";
import { LegacyInteractions } from "@/components/legacy-interactions";
import { BookingSuccessClient } from "@/components/booking-success-client";
import { GoogleReviewsSection } from "@/components/google-reviews-section";
import { trees } from "@/content/routes";
import { getRequestLocale, localizeMarkupTree, prefixInternalHref, translateUiLabel } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Booking Confirmed | TourlyTransfer",
  description: "Your TourlyTransfer booking summary and payment confirmation.",
  robots: { index: false, follow: false },
};

export default async function BookingSuccessPage() {
  const { lang } = await getRequestLocale();
  return (
    <>
      <Markup tree={localizeMarkupTree(trees["35d7cdf31b1976ee0cd7"], lang)} />
      <Markup tree={localizeMarkupTree(trees["38aeb547d855d427204c"], lang)} />
      <main className="inner-main">
        <section
          className="page-hero compact"
          style={{ "--page-image": "url(/assets/hero.webp)" } as React.CSSProperties}
        >
          <div className="wrap page-hero-content">
            <div className="breadcrumbs">
              <a href={prefixInternalHref("/", lang)}>{translateUiLabel("Home", lang)}</a>
              <span>/</span>
              <span>{translateUiLabel("Booking confirmation", lang)}</span>
            </div>
            <p className="eyebrow hero-eyebrow">
              <span></span>{translateUiLabel("BOOKING CONFIRMATION", lang)}
            </p>
            <h1>{translateUiLabel("Thank you for your reservation", lang)}</h1>
            <p>{translateUiLabel("Your Vienna chauffeur itinerary and confirmation details.", lang)}</p>
          </div>
        </section>
        <Suspense fallback={<div className="wrap" style={{ paddingBlock: 48 }}>Loading booking details…</div>}>
          <BookingSuccessClient lang={lang} />
        </Suspense>
      </main>
      <GoogleReviewsSection />
      <Markup tree={localizeMarkupTree(trees["1642ad044cef9d114ceb"], lang)} />
      <LegacyInteractions scripts={["site.js"]} />
    </>
  );
}
