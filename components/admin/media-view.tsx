"use client";

import { useState, type ChangeEvent } from "react";
import type { MediaAssetItem } from "@/lib/admin-data";

export function MediaView({ initialItems }: { initialItems: MediaAssetItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setNotice("");
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/media/", { method: "POST", body: fd });
    const data = (await res.json()) as { ok?: boolean; item?: MediaAssetItem; error?: string };
    setUploading(false);
    if (res.ok && data.item) {
      setItems((prev) => [data.item!, ...prev]);
      setNotice(`Uploaded "${data.item.name}" to public/assets/.`);
    } else {
      setError(data.error || "Upload failed.");
    }
    e.target.value = "";
  };

  const handleDelete = async (name: string) => {
    if (!confirm(`Delete "${name}" (a backup copy is preserved)?`)) return;
    const res = await fetch(`/api/admin/media/?name=${encodeURIComponent(name)}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.name !== name));
      setNotice(`Deleted "${name}" (backup saved).`);
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Media Library ({items.length} Assets)</h1>
          <p>Manage images stored in public/assets/ for fleet, blog, and hero visuals.</p>
        </div>
        <label className="tt-btn tt-btn-gold" style={{ cursor: "pointer" }}>
          {uploading ? "Uploading..." : "+ Upload Image"}
          <input type="file" accept=".jpg,.jpeg,.png,.webp,.svg,.gif,.avif" hidden onChange={handleUpload} />
        </label>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}
      {error && <div className="tt-alert tt-alert-danger">{error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
        {items.map((item) => (
          <div key={item.name} className="tt-card" style={{ marginBottom: 0 }}>
            <div style={{ height: 150, background: "var(--tt-ink-soft)" }}>
              <img src={item.url} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div className="tt-card-body" style={{ padding: 12 }}>
              <div style={{ fontWeight: 600, fontSize: "0.8rem", wordBreak: "break-all" }}>{item.name}</div>
              <div style={{ fontSize: "0.72rem", color: "var(--tt-text-muted)", margin: "4px 0 10px" }}>
                {(item.size / 1024).toFixed(1)} KB
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                <button
                  type="button"
                  className="tt-btn tt-btn-outline tt-btn-sm"
                  onClick={() => { navigator.clipboard?.writeText(item.url); setNotice(`Copied ${item.url}`); }}
                >
                  Copy URL
                </button>
                <button type="button" className="tt-btn tt-btn-danger tt-btn-sm" onClick={() => handleDelete(item.name)}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
