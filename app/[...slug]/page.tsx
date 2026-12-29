import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { TourPage } from "@/components/tour-page";
import { Markup } from "@/components/markup";
import { LegacyInteractions } from "@/components/legacy-interactions";
import { BlogBookingSidebar } from "@/components/blog-booking-sidebar";
import { GoogleReviewsSection } from "@/components/google-reviews-section";
import { pageForSlug, trees } from "@/content/routes";
import { getPublishedPublicBlog, getRelatedPublicBlogs, parseValidJsonLd } from "@/lib/public-blogs";
import { getPublicSeoForRoute } from "@/lib/public-seo";
import "@/components/blog-article.css";

type Props = { params: Promise<{ slug: string[] }> };

export const dynamic = "force-dynamic";
export const dynamicParams = true;

function isBlogArticleSlug(slug: string[]): boolean {
  return slug.length === 1 && /^blog-[a-z0-9-]+(?:\.html)?$/i.test(slug[0]);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (isBlogArticleSlug(slug)) {
    const { post, dbOnline } = await getPublishedPublicBlog(slug[0]);
    if (post) {
      return {
        title: post.meta_title || `${post.title} | TourlyTransfer`,
        description: post.meta_desc || post.title,
        alternates: { canonical: `https://tourlytransfer.com/${post.slug}.html/` },
      };
    }
    if (dbOnline) return {};
  }
  const page = pageForSlug(slug);
  if (!page) return {};
  const canonPath = `/${slug.join("/")}/`;
  const seo = await getPublicSeoForRoute(canonPath);
  return {
    title: seo?.title || page.title,
    description: seo?.description || page.description,
    alternates: { canonical: seo?.canonical || `https://tourlytransfer.com${canonPath}` },
  };
}

export default async function SiteRoute({ params }: Props) {
  const { slug } = await params;

  if (isBlogArticleSlug(slug)) {
    const { post, dbOnline } = await getPublishedPublicBlog(slug[0]);
    if (post) {
      const [schemaJson, relatedBlogs] = await Promise.all([
        Promise.resolve(parseValidJsonLd(post.schema_json)),
        getRelatedPublicBlogs(post.slug, post.category, 5),
      ]);
      return (
        <>
          {schemaJson && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: schemaJson }}
            />
          )}
          <Markup tree={trees["35d7cdf31b1976ee0cd7"]} />
          <Markup tree={trees["38aeb547d855d427204c"]} />
          <main className="inner-main">
            <section
              className="page-hero compact"
              style={{ "--page-image": `url(${post.image})` } as CSSProperties}
            >
              <div className="wrap page-hero-content">
                <div className="breadcrumbs">
                  <a href="/">Home</a>
                  <span>/</span>
                  <a href="/blog/">Blog</a>
                  <span>/</span>
                  <span>{post.title}</span>
                </div>
                <p className="eyebrow hero-eyebrow">
                  <span></span>
                  {post.category.toUpperCase()}
                </p>
                <h1>{post.title}</h1>
                {post.meta_desc && <p>{post.meta_desc}</p>}
                <div className="page-hero-actions">
                  <a className="btn gold" href="/booking/">
                    Book your chauffeur
                  </a>
                  <a className="btn outline-white" href="/blog/">
                    All travel guides
                  </a>
                </div>
              </div>
            </section>

            <section className="section inner-section ">
              <div className="wrap">
                <div className="blog-article-layout">
                  <div className="article-preview blog-article-body">
                    <div className="blog-article-meta">
                      <span>By {post.author}</span>
                      {post.date && <span>Published {post.date}</span>}
                      <span>{post.read_time}</span>
                      <span>{post.category}</span>
                    </div>
                    <figure className="blog-featured-media">
                      <img src={post.image} alt={post.image_alt || post.title} />
                    </figure>
                    {post.content ? (
                      <div dangerouslySetInnerHTML={{ __html: post.content }} />
                    ) : (
                      <p>Full guide details are being updated. Contact our concierge for route advice.</p>
                    )}
                  </div>

                  <aside className="blog-sidebar" aria-label="Booking and related travel guides">
                    <BlogBookingSidebar />

                    {relatedBlogs.length > 0 && (
                      <div className="blog-sidebar-card">
                        <span className="detail-card-kicker">RELATED GUIDES</span>
                        <h3>Continue Reading</h3>
                        <div className="blog-related-list">
                          {relatedBlogs.map((rel) => (
                            <a
                              key={rel.slug}
                              href={`/${rel.slug}.html/`}
                              className="blog-related-item"
                            >
                              <img src={rel.image} alt={rel.image_alt || rel.title} loading="lazy" />
                              <div>
                                <strong>{rel.title}</strong>
                                <small>
                                  {rel.category} · {rel.read_time}
                                </small>
                              </div>
                            </a>
                          ))}
                        </div>
                        <div style={{ marginTop: 14 }}>
                          <a href="/blog/" className="text-link">
                            View all travel guides
                          </a>
                        </div>
                      </div>
                    )}
                  </aside>
                </div>

                <div className="page-section-head">
                  <h2>Continue exploring</h2>
                </div>
                <div className="detail-card-grid">
                  <a className="detail-card" href="/airport-transfer/">
                    <span className="detail-card-kicker">Airport</span>
                    <h3>Airport transfers</h3>
                    <p>Vienna International Airport.</p>
                    <span className="text-link">View details</span>
                  </a>
                  <a className="detail-card" href="/austria-private-transfers/">
                    <span className="detail-card-kicker">Transfers</span>
                    <h3>City transfers</h3>
                    <p>Private journeys across Central Europe.</p>
                    <span className="text-link">View details</span>
                  </a>
                  <a className="detail-card" href="/blog/">
                    <span className="detail-card-kicker">Journal</span>
                    <h3>All travel guides</h3>
                    <p>Return to the travel journal.</p>
                    <span className="text-link">View details</span>
                  </a>
                </div>
              </div>
            </section>
          </main>
          <GoogleReviewsSection />
          <Markup tree={trees["1642ad044cef9d114ceb"]} />
          <Markup tree={trees["adea026a3b8e2b4901fc"]} />
          <LegacyInteractions scripts={["site.js", "data.js", "app.js"]} />
        </>
      );
    }

    if (dbOnline) {
      notFound();
    }
  }

  const page = pageForSlug(slug);
  if (!page) notFound();
  const canonPath = `/${slug.join("/")}/`;
  const seo = await getPublicSeoForRoute(canonPath);
  return (
    <>
      {seo?.schemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: seo.schemaJson }}
        />
      )}
      <TourPage page={page} />
    </>
  );
}
