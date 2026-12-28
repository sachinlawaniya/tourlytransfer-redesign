import { Suspense } from "react";
import type { Metadata } from "next";
import { Markup } from "@/components/markup";
import { LegacyInteractions } from "@/components/legacy-interactions";
import { BookingSuccessClient } from "@/components/booking-success-client";
import { GoogleReviewsSection } from "@/components/google-reviews-section";
import { trees } from "@/content/routes";

export const metadata: Metadata = {
  title: "Booking Confirmed | TourlyTransfer",
  description: "Your TourlyTransfer booking summary and payment confirmation.",
  robots: { index: false, follow: false },
};

export default function BookingSuccessPage() {
  return (
    <>
      <Markup tree={trees["35d7cdf31b1976ee0cd7"]} />
      <Markup tree={trees["38aeb547d855d427204c"]} />
      <main className="inner-main">
        <section
          className="page-hero compact"
          style={{ "--page-image": "url(/assets/hero.webp)" } as React.CSSProperties}
        >
          <div className="wrap page-hero-content">
            <div className="breadcrumbs">
              <a href="/">Home</a>
              <span>/</span>
              <span>Booking confirmation</span>
            </div>
            <p className="eyebrow hero-eyebrow">
              <span></span>BOOKING CONFIRMATION
            </p>
            <h1>Thank you for your reservation</h1>
            <p>Your Vienna chauffeur itinerary and confirmation details.</p>
          </div>
        </section>
        <Suspense fallback={<div className="wrap" style={{ paddingBlock: 48 }}>Loading booking details…</div>}>
          <BookingSuccessClient />
        </Suspense>
      </main>
      <GoogleReviewsSection />
      <Markup tree={trees["1642ad044cef9d114ceb"]} />
      <LegacyInteractions scripts={["site.js"]} />
    </>
  );
}
