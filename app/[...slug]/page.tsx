import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { TourPage } from "@/components/tour-page";
import { Markup } from "@/components/markup";
import { LegacyInteractions } from "@/components/legacy-interactions";
import { BlogBookingSidebar } from "@/components/blog-booking-sidebar";
import { GoogleReviewsSection } from "@/components/google-reviews-section";
import { pageForSlug, trees } from "@/content/routes";
import { getPublishedPublicBlog, getRelatedPublicBlogs, parseValidJsonLd } from "@/lib/public-blogs";
import { getPublicSeoForRoute } from "@/lib/public-seo";
import { getRequestLocale, localizeMarkupTree, prefixInternalHref, translateUiLabel } from "@/lib/i18n";
import { isTranslatedRoute, languageAlternates, localizedUrl } from "@/lib/locale-routes";
import { getPageDictionary, localizeSchemaJson, translatePageText } from "@/lib/page-translations";
import { movedPath } from "@/lib/blog-links";
import { currentBlog, currentSchema, currentSeoText, firstImage } from "@/lib/current-prices";
import "@/components/blog-article.css";

type Props = { params: Promise<{ slug: string[] }> };

export const dynamic = "force-dynamic";
export const dynamicParams = true;

const SITE_URL = "https://tourlytransfer.com";

/** Picture at the top of a page. */
function pageImage(page: { parts?: Array<{ kind?: string; fragment: string }> }): string | null {
  const main = page.parts?.find((part) => part.kind === "main");
  return main ? firstImage(trees[main.fragment]) : null;
}

/** Link preview for WhatsApp, Facebook, LinkedIn and X. */
function preview(url: string, title: string, description: string, image: string | null | undefined, article = false) {
  const images = [image || "/assets/vienna-state-opera.jpg"];
  return {
    openGraph: { type: article ? ("article" as const) : ("website" as const), siteName: "TourlyTransfer", url, title, description, images },
    twitter: { card: "summary_large_image" as const, title, description, images },
  };
}

function isBlogArticleSlug(slug: string[]): boolean {
  return slug.length === 1 && /^blog-[a-z0-9-]+(?:\.html)?$/i.test(slug[0]);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (isBlogArticleSlug(slug)) {
    const { post: savedPost, dbOnline } = await getPublishedPublicBlog(slug[0]);
    if (savedPost) {
      const post = currentBlog(savedPost);
      const title = post.meta_title || `${post.title} | TourlyTransfer`;
      const description = post.meta_desc || post.title;
      const url = `${SITE_URL}/${post.slug}.html`;
      return {
        title,
        description,
        alternates: { canonical: url },
        ...preview(url, title, description, post.image, true),
      };
    }
    if (dbOnline) return {};
  }
  const page = pageForSlug(slug);
  if (!page) return {};
  const canonPath = `/${slug.join("/")}/`;
  const [{ lang }, seo] = await Promise.all([
    getRequestLocale(),
    getPublicSeoForRoute(canonPath),
  ]);
  const translated = isTranslatedRoute(canonPath);
  const canonical =
    lang !== "en" && translated
      ? localizedUrl(canonPath, lang)
      : seo?.canonical || localizedUrl(canonPath, "en");
  const localize = (primary: string | undefined, fallback: string) => {
    const source = primary || fallback;
    if (lang === "en" || !translated) return source;
    const direct = translatePageText(source, lang);
    return direct !== source ? direct : translatePageText(fallback, lang);
  };
  const title = localize(currentSeoText(canonPath, seo?.title), page.title);
  const description = localize(currentSeoText(canonPath, seo?.description), page.description);
  return {
    title,
    description,
    alternates: { canonical, languages: languageAlternates(canonPath) },
    ...preview(canonical, title, description, pageImage(page)),
  };
}

export default async function SiteRoute({ params }: Props) {
  const { slug } = await params;

  if (isBlogArticleSlug(slug)) {
    const { post: savedPost, dbOnline } = await getPublishedPublicBlog(slug[0]);
    if (savedPost) {
      const post = currentBlog(savedPost);
      const [schemaJson, relatedBlogs, { lang }] = await Promise.all([
        Promise.resolve(parseValidJsonLd(post.schema_json)),
        getRelatedPublicBlogs(post.slug, post.category, 5),
        getRequestLocale(),
      ]);
      return (
        <>
          {schemaJson && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: schemaJson }}
            />
          )}
          <Markup tree={localizeMarkupTree(trees["35d7cdf31b1976ee0cd7"], lang, { pageDict: getPageDictionary(lang) })} />
          <Markup tree={localizeMarkupTree(trees["38aeb547d855d427204c"], lang, { pageDict: getPageDictionary(lang) })} />
          <main className="inner-main">
            <section
              className="page-hero compact"
              style={{ "--page-image": `url(${post.image})` } as CSSProperties}
            >
              <div className="wrap page-hero-content">
                <div className="breadcrumbs">
                  <a href={prefixInternalHref("/", lang)}>{translateUiLabel("Home", lang)}</a>
                  <span>/</span>
                  <a href={prefixInternalHref("/blog/", lang)}>{translateUiLabel("Blog", lang)}</a>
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
                  <a className="btn gold" href={prefixInternalHref("/booking/", lang)}>
                    {translateUiLabel("Book your chauffeur", lang)}
                  </a>
                  <a className="btn outline-white" href={prefixInternalHref("/blog/", lang)}>
                    {translateUiLabel("All travel guides", lang)}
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
                              href={prefixInternalHref(`/${rel.slug}.html`, lang)}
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
                          <a href={prefixInternalHref("/blog/", lang)} className="text-link">
                            {translateUiLabel("All travel guides", lang)}
                          </a>
                        </div>
                      </div>
                    )}
                  </aside>
                </div>

                <div className="page-section-head">
                  <h2>{translateUiLabel("Explore every journey", lang)}</h2>
                </div>
                <div className="detail-card-grid">
                  <a className="detail-card" href={prefixInternalHref("/airport-transfer/", lang)}>
                    <span className="detail-card-kicker">{translateUiLabel("Airport Transfers", lang)}</span>
                    <h3>{translateUiLabel("Vienna Airport Transfer", lang)}</h3>
                    <p>{translateUiLabel("Flight-tracked meet & greet at VIE, luggage assistance and 60 minutes of free waiting.", lang)}</p>
                    <span className="text-link">{translateUiLabel("View details", lang)}</span>
                  </a>
                  <a className="detail-card" href={prefixInternalHref("/austria-private-transfers/", lang)}>
                    <span className="detail-card-kicker">{translateUiLabel("City Transfers", lang)}</span>
                    <h3>{translateUiLabel("Austria Private Transfers", lang)}</h3>
                    <p>{translateUiLabel("Private door-to-door journeys to cities and alpine resorts across Austria.", lang)}</p>
                    <span className="text-link">{translateUiLabel("View details", lang)}</span>
                  </a>
                  <a className="detail-card" href={prefixInternalHref("/blog/", lang)}>
                    <span className="detail-card-kicker">{translateUiLabel("Journal", lang)}</span>
                    <h3>{translateUiLabel("All travel guides", lang)}</h3>
                    <p>{translateUiLabel("Vienna travel guides", lang)}</p>
                    <span className="text-link">{translateUiLabel("View details", lang)}</span>
                  </a>
                </div>
              </div>
            </section>
          </main>
          <GoogleReviewsSection />
          <Markup tree={localizeMarkupTree(trees["1642ad044cef9d114ceb"], lang, { pageDict: getPageDictionary(lang) })} />
          <Markup tree={localizeMarkupTree(trees["adea026a3b8e2b4901fc"], lang, { pageDict: getPageDictionary(lang) })} />
          <LegacyInteractions scripts={["site.js", "data.js", "app.js"]} />
        </>
      );
    }

    if (dbOnline) {
      const moved = movedPath(slug, () => false);
      if (moved) permanentRedirect(moved);
      notFound();
    }
  }

  const page = pageForSlug(slug);
  if (!page) {
    const moved = movedPath(slug, (path) => Boolean(pageForSlug(path.split("/").filter(Boolean))));
    if (moved) permanentRedirect(moved);
    notFound();
  }
  const canonPath = `/${slug.join("/")}/`;
  const [seo, { lang }] = await Promise.all([
    getPublicSeoForRoute(canonPath),
    getRequestLocale(),
  ]);
  // The admin panel wins; pages without a saved schema use the one in content/pages.json.
  const builtIn = (page as { schema?: unknown }).schema;
  const sourceSchema = currentSchema(
    canonPath,
    seo?.schemaJson || (builtIn ? JSON.stringify(builtIn) : undefined),
    pageImage(page)
  );
  const schemaJson = isTranslatedRoute(canonPath)
    ? localizeSchemaJson(sourceSchema, lang)
    : sourceSchema;
  return (
    <>
      {schemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: schemaJson }}
        />
      )}
      <TourPage page={page} />
    </>
  );
}