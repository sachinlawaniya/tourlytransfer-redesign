"use client";

import { useState } from "react";
import type { ReviewItem, ReviewsConfig } from "@/lib/admin-data";

export function ReviewsView({
  initialConfig,
  initialItems,
}: {
  initialConfig: ReviewsConfig;
  initialItems: ReviewItem[];
}) {
  const [config, setConfig] = useState(initialConfig);
  const [items, setItems] = useState(initialItems);
  const [editing, setEditing] = useState<ReviewItem | null>(null);
  const [notice, setNotice] = useState("");

  const saveConfig = async () => {
    const res = await fetch("/api/admin/reviews/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "config", config }),
    });
    if (res.ok) setNotice("Google Reviews settings saved.");
  };

  const saveItem = async () => {
    if (!editing || !editing.author.trim()) return;
    const res = await fetch("/api/admin/reviews/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "item", item: editing }),
    });
    if (res.ok) {
      const fresh = await fetch("/api/admin/reviews/");
      const data = (await fresh.json()) as { items?: ReviewItem[] };
      if (data.items) setItems(data.items);
      setEditing(null);
      setNotice("Review saved.");
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    const res = await fetch(`/api/admin/reviews/?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      setNotice("Review removed.");
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Google Reviews & Trust Management ({items.length})</h1>
          <p>Configure Google Business rating metrics and curate verified guest testimonials.</p>
        </div>
        <button
          type="button"
          className="tt-btn tt-btn-gold"
          onClick={() =>
            setEditing({
              id: "",
              author: "",
              country: "",
              date: new Date().toISOString().slice(0, 10),
              rating: 5,
              trip: "",
              vehicle: "",
              content: "",
              status: "PUBLISHED",
            })
          }
        >
          + Add Review
        </button>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}

      <div className="tt-card">
        <div className="tt-card-header">
          <div className="tt-card-title">Google Rating Summary Configuration</div>
          <button type="button" className="tt-btn tt-btn-navy tt-btn-sm" onClick={saveConfig}>Save Settings</button>
        </div>
        <div className="tt-card-body" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          <div className="tt-form-group"><label className="tt-label">Google Rating</label><input type="number" step="0.1" className="tt-input" value={config.google_rating} onChange={(e) => setConfig({ ...config, google_rating: Number(e.target.value) })} /></div>
          <div className="tt-form-group"><label className="tt-label">Total Reviews</label><input type="number" className="tt-input" value={config.total_reviews} onChange={(e) => setConfig({ ...config, total_reviews: Number(e.target.value) })} /></div>
          <div className="tt-form-group"><label className="tt-label">Google Maps URL</label><input className="tt-input" value={config.google_maps_url} onChange={(e) => setConfig({ ...config, google_maps_url: e.target.value })} /></div>
        </div>
      </div>

      <div className="tt-card">
        <div className="tt-table-wrapper">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Author</th>
                <th>Rating</th>
                <th>Content</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.slice(0, 50).map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.author}</strong><div style={{ fontSize: "0.74rem", color: "var(--tt-text-muted)" }}>{r.date}</div></td>
                  <td style={{ color: "var(--tt-gold-dark)" }}>{"★".repeat(r.rating || 5)}</td>
                  <td style={{ maxWidth: 420, fontSize: "0.82rem" }}>{r.content}</td>
                  <td><span className={`tt-badge ${r.status === "DRAFT" ? "tt-badge-pending" : "tt-badge-paid"}`}>{r.status}</span></td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button type="button" className="tt-btn tt-btn-outline tt-btn-sm" onClick={() => setEditing({ ...r })}>Edit</button>
                      <button type="button" className="tt-btn tt-btn-danger tt-btn-sm" onClick={() => deleteItem(r.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="tt-modal-backdrop" onClick={() => setEditing(null)}>
          <div className="tt-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="tt-modal-header">
              <h3 style={{ color: "#fff" }}>{editing.id ? "Edit Review" : "Add Review"}</h3>
              <button type="button" className="tt-modal-close" onClick={() => setEditing(null)}>×</button>
            </div>
            <div className="tt-modal-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="tt-form-group"><label className="tt-label">Author</label><input className="tt-input" value={editing.author} onChange={(e) => setEditing({ ...editing, author: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Status</label>
                  <select className="tt-select" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="FEATURED">FEATURED</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
                <div className="tt-form-group"><label className="tt-label">Rating (1-5)</label><input type="number" min={1} max={5} className="tt-input" value={editing.rating ?? 5} onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })} /></div>
                <div className="tt-form-group"><label className="tt-label">Date</label><input type="date" className="tt-input" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} /></div>
              </div>
              <div className="tt-form-group"><label className="tt-label">Review Content</label><textarea className="tt-textarea" value={editing.content} onChange={(e) => setEditing({ ...editing, content: e.target.value })} /></div>
            </div>
            <div className="tt-modal-footer">
              <button type="button" className="tt-btn tt-btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="button" className="tt-btn tt-btn-gold" onClick={saveItem}>Save Review</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
