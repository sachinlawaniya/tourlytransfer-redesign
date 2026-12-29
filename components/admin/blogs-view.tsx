"use client";

import { useMemo, useState } from "react";
import type { BlogPostItem } from "@/lib/admin-data";

export function BlogsView({ initialBlogs }: { initialBlogs: BlogPostItem[] }) {
  const [blogs, setBlogs] = useState(initialBlogs);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [editing, setEditing] = useState<BlogPostItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(blogs.map((b) => b.category || "Travel Guides")))],
    [blogs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return blogs.filter((b) => {
      const okCat = catFilter === "ALL" || b.category === catFilter;
      const hay = `${b.title} ${b.slug} ${b.category} ${b.author}`.toLowerCase();
      return okCat && (!q || hay.includes(q));
    });
  }, [blogs, search, catFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openNew = () => {
    setEditing({
      slug: "",
      title: "",
      meta_title: "",
      meta_desc: "",
      focus_keyword: "",
      category: "Travel Guides",
      read_time: "5 min read",
      image: "assets/hero.webp",
      image_alt: "",
      author: "TourlyTransfer Concierge",
      date: new Date().toISOString().slice(0, 10),
      status: "PUBLISHED",
      content: "",
      schema_json: "",
    });
  };

  const openEdit = async (slug: string) => {
    setLoadingDetail(true);
    const res = await fetch(`/api/admin/blogs/?slug=${encodeURIComponent(slug)}`);
    setLoadingDetail(false);
    if (res.ok) {
      const data = (await res.json()) as { blog?: BlogPostItem };
      if (data.blog) setEditing(data.blog);
    } else {
      const found = blogs.find((b) => b.slug === slug);
      if (found) setEditing({ ...found, content: "", schema_json: "" });
    }
  };

  const handleSave = async () => {
    if (!editing || !editing.title.trim()) return;
    const res = await fetch("/api/admin/blogs/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    const data = (await res.json()) as { ok?: boolean; slug?: string; error?: string };
    if (res.ok && data.ok) {
      const listRes = await fetch("/api/admin/blogs/");
      const listData = (await listRes.json()) as { blogs?: BlogPostItem[] };
      if (listData.blogs) setBlogs(listData.blogs);
      setEditing(null);
      setNotice(`Article "${data.slug}" saved in database.`);
    } else {
      alert(data.error || "Could not save blog article.");
    }
  };

  const handleDelete = async (slug: string) => {
    if (!confirm(`Delete article "${slug}"?`)) return;
    const res = await fetch(`/api/admin/blogs/?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
    if (res.ok) {
      setBlogs((prev) => prev.filter((b) => b.slug !== slug));
      setNotice(`Article "${slug}" deleted.`);
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Blog CMS & SEO Hub ({blogs.length} Articles)</h1>
          <p>Author luxury travel guides, edit metadata, and manage published articles in MariaDB.</p>
        </div>
        <button type="button" className="tt-btn tt-btn-gold" onClick={openNew}>+ New Blog Post</button>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}
      {loadingDetail && <div className="tt-alert tt-alert-success">Loading article content...</div>}

      <div className="tt-filter-bar">
        <input
          type="text"
          placeholder="Search articles by title, slug, author..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          style={{ minWidth: 260, flex: 1 }}
        />
        <select value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="tt-card">
        <div className="tt-table-wrapper">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Title & Slug</th>
                <th>Category</th>
                <th>Date</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((b) => (
                <tr key={b.slug}>
                  <td>
                    <strong>{b.title}</strong>
                    <div style={{ fontSize: "0.75rem", color: "var(--tt-text-muted)" }}>/{b.slug}.html</div>
                  </td>
                  <td><span className="tt-badge tt-badge-gold">{b.category}</span></td>
                  <td>{b.date}</td>
                  <td>
                    <span className={`tt-badge ${b.status === "PUBLISHED" ? "tt-badge-paid" : "tt-badge-pending"}`}>
                      {b.status}
                    </span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <a href={`/${b.slug}.html/`} target="_blank" rel="noopener noreferrer" className="tt-btn tt-btn-outline tt-btn-sm">View</a>
                      <button type="button" className="tt-btn tt-btn-outline tt-btn-sm" onClick={() => openEdit(b.slug)}>Edit</button>
                      <button type="button" className="tt-btn tt-btn-danger tt-btn-sm" onClick={() => handleDelete(b.slug)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "12px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--tt-border)" }}>
          <span style={{ fontSize: "0.8rem", color: "var(--tt-text-muted)" }}>
            Page {page} of {totalPages} ({filtered.length} matching articles)
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="tt-btn tt-btn-outline tt-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
            <button type="button" className="tt-btn tt-btn-outline tt-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {editing && (
        <div className="tt-modal-backdrop" onClick={() => setEditing(null)}>
          <div className="tt-modal-card" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
            <div className="tt-modal-header">
              <h3 style={{ color: "#fff" }}>{editing.slug ? `Edit: ${editing.slug}` : "Create Blog Article"}</h3>
              <button type="button" className="tt-modal-close" onClick={() => setEditing(null)}>×</button>
            </div>
            <div className="tt-modal-body">
              <div className="tt-form-group"><label className="tt-label">Article Title</label><input className="tt-input" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="tt-form-group"><label className="tt-label">URL Slug</label><input className="tt-input" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Category</label><input className="tt-input" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Publish Date</label><input type="date" className="tt-input" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Status</label>
                  <select className="tt-select" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
              </div>
              <div className="tt-form-group"><label className="tt-label">Featured Image Path (e.g. assets/example.webp)</label><input className="tt-input" value={editing.image || ""} onChange={(e) => setEditing({ ...editing, image: e.target.value })} /></div>
              <div className="tt-form-group"><label className="tt-label">SEO Meta Title</label><input className="tt-input" value={editing.meta_title} onChange={(e) => setEditing({ ...editing, meta_title: e.target.value })} /></div>
              <div className="tt-form-group"><label className="tt-label">SEO Meta Description</label><textarea className="tt-textarea" value={editing.meta_desc} onChange={(e) => setEditing({ ...editing, meta_desc: e.target.value })} /></div>
              <div className="tt-form-group"><label className="tt-label">Article Body (HTML)</label><textarea className="tt-textarea" style={{ minHeight: 180, fontFamily: "monospace" }} value={editing.content || ""} onChange={(e) => setEditing({ ...editing, content: e.target.value })} /></div>
            </div>
            <div className="tt-modal-footer">
              <button type="button" className="tt-btn tt-btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="button" className="tt-btn tt-btn-gold" onClick={handleSave}>Save Article</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
