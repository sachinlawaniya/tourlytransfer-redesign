import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "TourlyTransfer | Private Chauffeur & Luxury Transfers in Vienna",
  description: "TourlyTransfer premium redesign preview.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en">
    <head>
      <link rel="stylesheet" href="/style.css" />
      <link rel="stylesheet" href="/pages.css" />
    </head>
    <body>{children}</body>
  </html>;
}
