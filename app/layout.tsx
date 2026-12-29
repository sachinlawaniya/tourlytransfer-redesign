import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MobileBookFloat } from "@/components/mobile-book-float";

export const metadata: Metadata = {
  metadataBase: new URL("https://tourlytransfer.com"),
  robots: { index: true, follow: true },
  title: "Vienna Chauffeur Service & Private Transfers | TourlyTransfer",
  description:
    "Book a private chauffeur in Vienna for airport transfers, hourly hire, corporate travel and private day tours in Mercedes-Benz vehicles with fixed pricing.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en">
    <head>
      <link rel="stylesheet" href="/style.css" />
      <link rel="stylesheet" href="/pages.css" />
    </head>
    <body>{children}<MobileBookFloat /></body>
  </html>;
}
