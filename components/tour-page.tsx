import { Fragment } from "react";
import { attrsToProps, Markup, type MarkupNode } from "./markup";
import { LegacyInteractions } from "./legacy-interactions";
import { GoogleReviewsSection } from "./google-reviews-section";
import { trees, type TourPage as TourPageData } from "@/content/routes";
import { getTranslationsData } from "@/lib/admin-data";
import { getRequestLocale, localizeMarkupTree } from "@/lib/i18n";
import { getPageDictionary } from "@/lib/page-translations";

const FOOTER_FRAGMENT_ID = "1642ad044cef9d114ceb";

function isFaqSection(node: MarkupNode, index: number): boolean {
  if (index === 0 || !node || typeof node === "string" || node.tag !== "section") return false;
  const id = node.attrs?.id || "";
  const cls = node.attrs?.class || "";
  return id === "faq" || id === "fleet-faq" || /(?:^|\s)faq(?:\s|$)/.test(cls);
}

function isClosingCtaSection(node: MarkupNode, index: number): boolean {
  if (index === 0 || !node || typeof node === "string" || node.tag !== "section") return false;
  const id = node.attrs?.id || "";
  const cls = node.attrs?.class || "";
  return id === "fleet-cta" || /(?:^|\s)inner-cta(?:\s|$)/.test(cls) || /(?:^|\s)closing(?:\s|$)/.test(cls);
}

function findReviewsInsertionIndex(children: MarkupNode[]): number {
  const faqIdx = children.findIndex((c, idx) => isFaqSection(c, idx));
  if (faqIdx > 0) return faqIdx;
  const ctaIdx = children.findIndex((c, idx) => isClosingCtaSection(c, idx));
  if (ctaIdx > 0) return ctaIdx;
  return children.length;
}

export async function TourPage({
  page,
  isHome = false,
}: {
  page: TourPageData;
  isHome?: boolean;
}) {
  const [{ lang }, allDict] = await Promise.all([
    getRequestLocale(),
    getTranslationsData(),
  ]);
  const dbLexicon = lang !== "en" ? allDict[lang] || {} : {};
  const pageDict = getPageDictionary(lang);
  let reviewsInserted = false;

  return (
    <>
      {page.parts.map((part, index) => {
        const rawTree = trees[part.fragment];
        const tree = localizeMarkupTree(rawTree, lang, { isHome, dbLexicon, pageDict });

        if (tree && typeof tree !== "string" && tree.tag === "main" && !reviewsInserted) {
          reviewsInserted = true;
          const insertIdx = findReviewsInsertionIndex(tree.children);
          const mainProps = attrsToProps("main", tree.attrs);
          return (
            <main key={`${part.fragment}-${index}`} {...mainProps}>
              {tree.children.slice(0, insertIdx).map((child, ci) => (
                <Markup key={`pre-${ci}`} tree={child} />
              ))}
              <GoogleReviewsSection />
              {tree.children.slice(insertIdx).map((child, ci) => (
                <Markup key={`post-${insertIdx + ci}`} tree={child} />
              ))}
            </main>
          );
        }

        if (part.fragment === FOOTER_FRAGMENT_ID && !reviewsInserted) {
          reviewsInserted = true;
          return (
            <Fragment key={`${part.fragment}-${index}`}>
              <GoogleReviewsSection />
              <Markup tree={tree} />
            </Fragment>
          );
        }

        return <Markup key={`${part.fragment}-${index}`} tree={tree} />;
      })}
      <LegacyInteractions scripts={page.scripts} />
    </>
  );
}