"use client";

import { useState } from "react";
import type { SeoRouteItem } from "@/lib/admin-data";

export function SeoView({ initialRoutes }: { initialRoutes: SeoRouteItem[] }) {
  const [routes, setRoutes] = useState(initialRoutes);
  const [selectedPath, setSelectedPath] = useState(initialRoutes[0]?.path || "/");
  const active = routes.find((r) => r.path === selectedPath) || routes[0];
  const [title, setTitle] = useState(active?.title || "");
  const [desc, setDesc] = useState(active?.desc || "");
  const [canonical, setCanonical] = useState(active?.canonical || "");
  const [notice, setNotice] = useState("");

  const selectRoute = (r: SeoRouteItem) => {
    setSelectedPath(r.path);
    setTitle(r.title);
    setDesc(r.desc);
    setCanonical(r.canonical);
    setNotice("");
  };

  const handleSave = async () => {
    if (!active) return;
    const res = await fetch("/api/admin/seo/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: active.path, name: active.name, title, desc, canonical }),
    });
    const data = (await res.json()) as { routes?: SeoRouteItem[] };
    if (res.ok && data.routes) {
      setRoutes(data.routes);
      setNotice(`SEO metadata for "${active.path}" updated in database.`);
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>SEO & Sitemap Engine ({routes.length} Core Routes)</h1>
          <p>Configure search engine indexing, SERP snippets, and canonical URLs.</p>
        </div>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 18 }}>
        <div className="tt-card" style={{ marginBottom: 0 }}>
          <div className="tt-card-header"><div className="tt-card-title">Routes</div></div>
          <div className="tt-card-body" style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 540, overflowY: "auto" }}>
            {routes.map((r) => (
              <button
                key={r.path}
                type="button"
                onClick={() => selectRoute(r)}
                style={{
                  textAlign: "left",
                  padding: "10px 12px",
                  borderRadius: 6,
                  border: `1px solid ${r.path === active?.path ? "#c9a35b" : "#e5e5ea"}`,
                  background: r.path === active?.path ? "rgba(201, 163, 91, 0.14)" : "#fbf8f2",
                  cursor: "pointer",
                }}
              >
                <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>{r.name}</div>
                <div style={{ fontSize: "0.74rem", color: "#6e6e73" }}>{r.path}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="tt-card" style={{ marginBottom: 0 }}>
          <div className="tt-card-header">
            <div className="tt-card-title">{active?.name} ({active?.path})</div>
            <button type="button" className="tt-btn tt-btn-gold" onClick={handleSave}>Save SEO</button>
          </div>
          <div className="tt-card-body">
            <div className="tt-form-group"><label className="tt-label">Meta Title ({title.length} chars)</label><input className="tt-input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div className="tt-form-group"><label className="tt-label">Meta Description ({desc.length} chars)</label><textarea className="tt-textarea" value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
            <div className="tt-form-group"><label className="tt-label">Canonical URL</label><input className="tt-input" value={canonical} onChange={(e) => setCanonical(e.target.value)} /></div>

            <div style={{ background: "#fbf8f2", border: "1px solid #e5e5ea", borderRadius: 8, padding: 14, marginTop: 16 }}>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#6e6e73", marginBottom: 6 }}>GOOGLE SERP PREVIEW</div>
              <div style={{ color: "#1a0dab", fontSize: "1.05rem", fontWeight: 600 }}>{title}</div>
              <div style={{ color: "#006621", fontSize: "0.8rem", margin: "2px 0" }}>{canonical}</div>
              <div style={{ color: "#545454", fontSize: "0.82rem" }}>{desc}</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
