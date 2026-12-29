import { getReviewsData } from "@/lib/admin-data";
import { getRequestLocale } from "@/lib/i18n";
import { translateReviewContent } from "@/lib/review-translations";
import { GoogleReviewsCarousel, type CarouselReviewItem } from "./google-reviews-carousel";

const EXCLUDED_SEEDED_REVIEWS = new Set(["rev-1", "rev-2", "rev-3", "rev-4", "rev-5"]);

export async function GoogleReviewsSection({
  isReviewsPage = false,
}: {
  isReviewsPage?: boolean;
}) {
  const [{ config, items }, { lang }] = await Promise.all([
    getReviewsData(),
    getRequestLocale(),
  ]);

  const published = items.filter(
    (r) =>
      !EXCLUDED_SEEDED_REVIEWS.has(r.id) &&
      ["PUBLISHED", "FEATURED"].includes(String(r.status || "").toUpperCase()) &&
      String(r.author || "").trim() &&
      String(r.content || "").trim()
  );

  // Prioritize rich detailed reviews + homepage + slider group reviews for the carousel
  const prioritized: CarouselReviewItem[] = [];
  const seen = new Set<string>();

  const pushItems = (list: typeof published) => {
    for (const r of list) {
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      prioritized.push({
        id: r.id,
        author: r.author,
        rating: Number(r.rating || 5),
        content: translateReviewContent(r.id, r.content, lang),
        country: r.country || undefined,
        trip: r.trip || undefined,
        vehicle: r.vehicle || undefined,
      });
    }
  };

  pushItems(published.filter((r) => String(r.status || "").toUpperCase() === "FEATURED"));
  pushItems(published.filter((r) => r.group === "homepage"));
  pushItems(published.filter((r) => r.group === "slider"));
  pushItems(published);

  const carouselReviews = prioritized.slice(0, 24);
  const googleMapsUrl =
    config.google_maps_url ||
    "https://search.google.com/local/reviews?placeid=ChIJN1Nh9ywHbUcREWzoYFhzXNA";

  return (
    <GoogleReviewsCarousel
      reviews={carouselReviews}
      googleRating={5.0}
      totalReviews={100}
      googleMapsUrl={googleMapsUrl}
      isReviewsPage={isReviewsPage}
      lang={lang}
    />
  );
}
