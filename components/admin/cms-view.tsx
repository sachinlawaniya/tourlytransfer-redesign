"use client";

import { useState } from "react";
import type { CmsPageSummary, CmsTextNode } from "@/lib/admin-data";

export function CmsView({
  pages,
  initialDetail,
}: {
  pages: CmsPageSummary[];
  initialDetail: { meta: CmsPageSummary; fields: CmsTextNode[] } | null;
}) {
  const [selectedRoute, setSelectedRoute] = useState(initialDetail?.meta.route || "/");
  const [title, setTitle] = useState(initialDetail?.meta.title || "");
  const [description, setDescription] = useState(initialDetail?.meta.description || "");
  const [fields, setFields] = useState<CmsTextNode[]>(initialDetail?.fields || []);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const loadRoute = async (route: string) => {
    setSelectedRoute(route);
    setNotice("");
    const res = await fetch(`/api/admin/cms/?route=${encodeURIComponent(route)}`);
    if (res.ok) {
      const data = (await res.json()) as {
        detail?: { meta: CmsPageSummary; fields: CmsTextNode[] };
      };
      if (data.detail) {
        setTitle(data.detail.meta.title);
        setDescription(data.detail.meta.description);
        setFields(data.detail.fields);
      }
    }
  };

  const handleSave = async () => {
    setSaving(true);
    const res = await fetch("/api/admin/cms/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        route: selectedRoute,
        title,
        description,
        updates: fields.map((f) => ({ fragmentId: f.fragmentId, path: f.path, text: f.text })),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice(`Saved changes to ${selectedRoute} (automatic backup created).`);
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Website Pages Content Editor</h1>
          <p>Edit page titles, descriptions, and copy nodes with automated backup guards.</p>
        </div>
        <a href={selectedRoute} target="_blank" rel="noopener" className="tt-btn tt-btn-outline">
          View {selectedRoute} Live ↗
        </a>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}

      <div className="tt-card">
        <div className="tt-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1 }}>
            <label className="tt-label" style={{ margin: 0, whiteSpace: "nowrap" }}>Select Page:</label>
            <select
              className="tt-select"
              value={selectedRoute}
              onChange={(e) => void loadRoute(e.target.value)}
              style={{ maxWidth: 480 }}
            >
              {pages.map((p) => (
                <option key={p.route} value={p.route}>
                  {p.route} — {p.title}
                </option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: "0.82rem", color: "#6e6e73" }}>
            Found <strong>{fields.length}</strong> editable text nodes
          </span>
        </div>
      </div>

      <div className="tt-card">
        <div className="tt-card-header">
          <div>
            <div className="tt-card-title">{selectedRoute} Content Fields</div>
            <div className="tt-card-subtitle">SEO title, meta description, headings, and paragraphs</div>
          </div>
          <button type="button" className="tt-btn tt-btn-gold" disabled={saving} onClick={handleSave}>
            {saving ? "Saving..." : `✓ Save Changes`}
          </button>
        </div>
        <div className="tt-card-body">
          <div className="tt-form-group">
            <label className="tt-label">Page Title (&lt;title&gt;)</label>
            <input className="tt-input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="tt-form-group">
            <label className="tt-label">Meta Description</label>
            <textarea className="tt-textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <hr style={{ border: 0, borderTop: "1px solid #e5e5ea", margin: "18px 0" }} />

          {fields.map((f, idx) => (
            <div
              key={`${f.fragmentId}-${f.path.join(".")}`}
              style={{ background: "#fbf8f2", padding: 12, borderRadius: 8, border: "1px solid #e5e5ea", marginBottom: 10 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span className="tt-badge tt-badge-gold">&lt;{f.tag}&gt;</span>
                <span style={{ fontSize: "0.72rem", color: "#6e6e73" }}>Field #{idx + 1}</span>
              </div>
              {f.text.length > 100 ? (
                <textarea
                  className="tt-textarea"
                  value={f.text}
                  onChange={(e) =>
                    setFields((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, text: e.target.value } : item))
                    )
                  }
                />
              ) : (
                <input
                  className="tt-input"
                  value={f.text}
                  onChange={(e) =>
                    setFields((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, text: e.target.value } : item))
                    )
                  }
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
