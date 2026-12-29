"use client";

import { useState } from "react";
import type { SeoRouteItem } from "@/lib/admin-data";

function formatSchemaText(raw?: string): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
}

export function SeoView({ initialRoutes }: { initialRoutes: SeoRouteItem[] }) {
  const [routes, setRoutes] = useState(initialRoutes);
  const [selectedPath, setSelectedPath] = useState(initialRoutes[0]?.path || "/");
  const active = routes.find((r) => r.path === selectedPath) || routes[0];
  const [title, setTitle] = useState(active?.title || "");
  const [desc, setDesc] = useState(active?.desc || "");
  const [canonical, setCanonical] = useState(active?.canonical || "");
  const [schemaJson, setSchemaJson] = useState(() => formatSchemaText(active?.schema_json));
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const selectRoute = (r: SeoRouteItem) => {
    setSelectedPath(r.path);
    setTitle(r.title);
    setDesc(r.desc);
    setCanonical(r.canonical);
    setSchemaJson(formatSchemaText(r.schema_json));
    setNotice("");
    setError("");
  };

  const handleSave = async () => {
    if (!active) return;
    setError("");
    setNotice("");
    const trimmedSchema = schemaJson.trim();
    if (trimmedSchema) {
      try {
        JSON.parse(trimmedSchema);
      } catch {
        setError("Schema JSON-LD is not valid JSON. Please check syntax before saving.");
        return;
      }
    }
    const res = await fetch("/api/admin/seo/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: active.path,
        name: active.name,
        title,
        desc,
        canonical,
        schema_json: trimmedSchema,
      }),
    });
    const data = (await res.json()) as { routes?: SeoRouteItem[]; error?: string };
    if (res.ok && data.routes) {
      setRoutes(data.routes);
      setNotice(`SEO metadata & JSON-LD schema for "${active.path}" updated in database.`);
    } else {
      setError(data.error || "Failed to save SEO route.");
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>SEO &amp; Sitemap Engine ({routes.length} Core Routes)</h1>
          <p>Configure search engine titles, meta descriptions, canonical URLs, and JSON-LD Schema.org markup.</p>
        </div>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}
      {error && <div className="tt-alert tt-alert-danger">{error}</div>}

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
                  borderRadius: 2,
                  border: `1px solid ${r.path === active?.path ? "var(--tt-gold-frame)" : "var(--tt-border)"}`,
                  background: r.path === active?.path ? "var(--tt-gold-soft)" : "var(--tt-paper)",
                  cursor: "pointer",
                }}
              >
                <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "var(--tt-ink)" }}>{r.name}</div>
                <div style={{ fontSize: "0.74rem", color: "var(--tt-text-muted)" }}>{r.path}</div>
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
            <div className="tt-form-group">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <label className="tt-label" style={{ marginBottom: 0 }}>JSON-LD Schema (Schema.org)</label>
                <button
                  type="button"
                  className="tt-btn"
                  style={{ padding: "3px 10px", fontSize: "0.75rem" }}
                  onClick={() => setSchemaJson((prev) => formatSchemaText(prev))}
                >
                  Format JSON
                </button>
              </div>
              <textarea
                className="tt-textarea"
                style={{ minHeight: 220, fontFamily: "monospace", fontSize: "0.78rem", lineHeight: 1.45 }}
                value={schemaJson}
                onChange={(e) => setSchemaJson(e.target.value)}
                placeholder='{"@context": "https://schema.org", "@graph": []}'
              />
            </div>

            <div className="tt-inset-box" style={{ marginTop: 16 }}>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--tt-text-muted)", marginBottom: 6 }}>GOOGLE SERP PREVIEW</div>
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
