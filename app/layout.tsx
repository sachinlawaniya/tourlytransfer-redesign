import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MobileBookFloat } from "@/components/mobile-book-float";
import { getRequestLocale } from "@/lib/i18n";
import { getClientDictionary } from "@/lib/page-translations";

export const metadata: Metadata = {
  metadataBase: new URL("https://tourlytransfer.com"),
  robots: { index: true, follow: true },
  title: "Vienna Chauffeur Service & Private Transfers | TourlyTransfer",
  description:
    "Book a private chauffeur in Vienna for airport transfers, hourly hire, corporate travel and private day tours in Mercedes-Benz vehicles with fixed pricing.",
  icons: {
    icon: [
      { url: "/assets/images/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/assets/images/logo.png", sizes: "256x256", type: "image/png" },
    ],
    apple: "/assets/images/apple-touch-icon.png",
  },
  // Link preview for WhatsApp, Facebook, LinkedIn and X. Title and text come from each page.
  openGraph: { type: "website", siteName: "TourlyTransfer", images: ["/assets/vienna-state-opera.jpg"] },
  twitter: { card: "summary_large_image", images: ["/assets/vienna-state-opera.jpg"] },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { lang, dir } = await getRequestLocale();
  const clientDict = lang === "en" ? null : getClientDictionary(lang);
  const bootstrapScript =
    clientDict &&
    `window.__TT_LANG__=${JSON.stringify(lang)};window.__TT_I18N__=${JSON.stringify(clientDict).replace(/</g, "\\u003c")};`;

  return (
    <html lang={lang} dir={dir}>
      <head>
        <link rel="stylesheet" href="/style.css" />
        <link rel="stylesheet" href="/pages.css" />
      </head>
      <body>
        {bootstrapScript && (
          <script dangerouslySetInnerHTML={{ __html: bootstrapScript }} />
        )}
        {children}
        <MobileBookFloat />
      </body>
    </html>
  );
}