import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  trailingSlash: true,
  poweredByHeader: false,
  outputFileTracingRoot: path.resolve(__dirname),
  images: { unoptimized: true },
  async redirects() {
    return [
      {
        source: "/services/vienna-airport-transfers",
        destination: "/airport-transfer/",
        permanent: true,
      },
      {
        source: "/services/vienna-airport-transfers/",
        destination: "/airport-transfer/",
        permanent: true,
      },
      {
        source: "/services/hourly-chauffeur-service-vienna",
        destination: "/hourly-chauffeur/",
        permanent: true,
      },
      {
        source: "/services/hourly-chauffeur-service-vienna/",
        destination: "/hourly-chauffeur/",
        permanent: true,
      },
      {
        source: "/services/vienna-chauffeur-service",
        destination: "/chauffeur-service/",
        permanent: true,
      },
      {
        source: "/services/vienna-chauffeur-service/",
        destination: "/chauffeur-service/",
        permanent: true,
      },
      {
        source: "/services/corporate-chauffeur",
        destination: "/corporate-chauffeur/",
        permanent: true,
      },
      {
        source: "/services/corporate-chauffeur/",
        destination: "/corporate-chauffeur/",
        permanent: true,
      },
      {
        source: "/services/event-transportation",
        destination: "/event-transportation/",
        permanent: true,
      },
      {
        source: "/services/event-transportation/",
        destination: "/event-transportation/",
        permanent: true,
      },
      {
        source: "/services/hallstatt-day-trip-from-vienna",
        destination: "/hallstatt-day-trip/",
        permanent: true,
      },
      {
        source: "/services/hallstatt-day-trip-from-vienna/",
        destination: "/hallstatt-day-trip/",
        permanent: true,
      },
      {
        source: "/services/salzburg-day-trip-from-vienna",
        destination: "/salzburg-day-trip/",
        permanent: true,
      },
      {
        source: "/services/salzburg-day-trip-from-vienna/",
        destination: "/salzburg-day-trip/",
        permanent: true,
      },
      {
        source: "/services/wachau-valley-day-trip-from-vienna",
        destination: "/wachau-valley-day-trip/",
        permanent: true,
      },
      {
        source: "/services/wachau-valley-day-trip-from-vienna/",
        destination: "/wachau-valley-day-trip/",
        permanent: true,
      },
      {
        source: "/services/bratislava-day-trip-from-vienna",
        destination: "/bratislava-day-trip/",
        permanent: true,
      },
      {
        source: "/services/bratislava-day-trip-from-vienna/",
        destination: "/bratislava-day-trip/",
        permanent: true,
      },
      {
        source: "/services/budapest-day-trip-from-vienna",
        destination: "/budapest-day-trip/",
        permanent: true,
      },
      {
        source: "/services/budapest-day-trip-from-vienna/",
        destination: "/budapest-day-trip/",
        permanent: true,
      },
      {
        source: "/services/prague-day-trip-from-vienna",
        destination: "/prague-day-trip/",
        permanent: true,
      },
      {
        source: "/services/prague-day-trip-from-vienna/",
        destination: "/prague-day-trip/",
        permanent: true,
      },
      {
        source: "/services/vienna-sightseeing-tour",
        destination: "/vienna-sightseeing-tour/",
        permanent: true,
      },
      {
        source: "/services/vienna-sightseeing-tour/",
        destination: "/vienna-sightseeing-tour/",
        permanent: true,
      },
      {
        source: "/services/custom-private-tours",
        destination: "/custom-private-tours/",
        permanent: true,
      },
      {
        source: "/services/custom-private-tours/",
        destination: "/custom-private-tours/",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/payment/quote.php", destination: "/api/payment/quote/" },
      { source: "/payment/create-checkout-session.php", destination: "/api/payment/create-checkout-session/" },
      { source: "/payment/create-booking-request.php", destination: "/api/payment/create-booking-request/" },
      { source: "/payment/submit-enquiry.php", destination: "/api/payment/submit-enquiry/" },
      { source: "/payment/verify.php", destination: "/api/payment/verify/" },
      { source: "/payment/webhook.php", destination: "/api/payment/webhook/" },
    ];
  },
};
export default config;
