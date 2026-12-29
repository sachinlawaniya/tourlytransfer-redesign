import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Markup } from "@/components/markup";
import { LegacyInteractions } from "@/components/legacy-interactions";
import { BlogDirectoryClient } from "@/components/blog-directory-client";
import { GoogleReviewsSection } from "@/components/google-reviews-section";
import { trees } from "@/content/routes";
import { listPublishedPublicBlogs } from "@/lib/public-blogs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vienna Travel Guides & Chauffeur Journal | TourlyTransfer",
  description:
    "Explore practical Vienna airport transfer, private chauffeur, and Central Europe day-trip travel guides published in our database.",
  alternates: { canonical: "https://tourlytransfer.com/blog/" },
};

export default async function BlogIndexPage() {
  const { blogs, categories } = await listPublishedPublicBlogs();

  return (
    <>
      <Markup tree={trees["35d7cdf31b1976ee0cd7"]} />
      <Markup tree={trees["38aeb547d855d427204c"]} />
      <main className="inner-main">
        <section
          className="page-hero "
          style={{ "--page-image": "url(/assets/city.webp)" } as CSSProperties}
        >
          <div className="wrap page-hero-content">
            <div className="breadcrumbs">
              <a href="/">Home</a>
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
              <a className="btn gold" href="/booking/">
                Book a transfer
              </a>
              <a className="btn outline-white" href="/contact/">
                Custom tour enquiry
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

            <BlogDirectoryClient blogs={blogs} categories={categories} />
          </div>
        </section>
      </main>
      <GoogleReviewsSection />
      <Markup tree={trees["1642ad044cef9d114ceb"]} />
      <LegacyInteractions scripts={["site.js"]} />
    </>
  );
}
