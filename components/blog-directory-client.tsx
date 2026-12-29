"use client";

import { useMemo, useState } from "react";
import type { PublicBlogSummary } from "@/lib/public-blogs";
import { prefixInternalHref, translateUiLabel, type SiteLocale } from "@/lib/i18n-shared";
import "@/components/blog-article.css";

export function BlogDirectoryClient({
  blogs,
  categories,
  lang = "en",
}: {
  blogs: PublicBlogSummary[];
  categories: string[];
  lang?: SiteLocale;
}) {
  const t = (s: string) => translateUiLabel(s, lang);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const filterButtons = useMemo(() => ["All", ...categories], [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return blogs.filter((blog) => {
      const catOk = activeCategory === "All" || blog.category === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      const hay = `${blog.title} ${blog.category} ${blog.meta_desc}`.toLowerCase();
      return hay.includes(q);
    });
  }, [blogs, search, activeCategory]);

  return (
    <>
      <div className="blog-controls">
        <label className="input-area">
          <span>{t("Search guides")}</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Vienna, airport, Salzburg..."
          />
        </label>
        <div className="filterbar">
          {filterButtons.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-button${activeCategory === cat ? " active" : ""}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat === "All" ? t("All") : cat}
            </button>
          ))}
        </div>
      </div>

      <p className="muted">
        {filtered.length} {t(filtered.length === 1 ? "guide" : "guides")}
      </p>

      <div className="blog-grid">
        {filtered.map((blog) => (
          <a
            key={blog.slug}
            href={prefixInternalHref(`/${blog.slug}.html/`, lang)}
            className="blog-card blog-card-link"
          >
            <img loading="lazy" src={blog.image} alt={blog.image_alt || blog.title} />
            <div>
              <span className="detail-card-kicker">{blog.category}</span>
              <h3>{blog.title}</h3>
              <span className="text-link">{t("Read guide")}</span>
            </div>
          </a>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="muted">{t("No matching guides. Try another destination.")}</p>
      )}
    </>
  );
}