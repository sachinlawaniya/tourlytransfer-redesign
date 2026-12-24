"use client";

import { useState } from "react";
import type { PricingRouteItem } from "@/lib/admin-data";

export function PricingView({ initialRoutes }: { initialRoutes: PricingRouteItem[] }) {
  const [routes, setRoutes] = useState(initialRoutes);
  const [editing, setEditing] = useState<PricingRouteItem | null>(null);
  const [notice, setNotice] = useState("");

  const handleSave = async () => {
    if (!editing || !editing.route.trim()) return;
    const res = await fetch("/api/admin/pricing/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    const data = (await res.json()) as { routes?: PricingRouteItem[] };
    if (res.ok && data.routes) {
      setRoutes(data.routes);
      setEditing(null);
      setNotice("Pricing route saved.");
    }
  };

  const handleDelete = async (id?: number) => {
    if (!id || !confirm("Delete this pricing route?")) return;
    const res = await fetch(`/api/admin/pricing/?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setRoutes((prev) => prev.filter((r) => r.id !== id));
      setNotice("Pricing route removed.");
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Routes & Fixed Pricing Reference</h1>
          <p>Official pricing matrix, cross-border vignette surcharges, and add-on extras.</p>
        </div>
        <button
          type="button"
          className="tt-btn tt-btn-gold"
          onClick={() => setEditing({ route: "", dist: "", time: "", sedan: "", van: "", country: "AT" })}
        >
          + Add Route
        </button>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}

      <div className="tt-card">
        <div className="tt-card-header"><div className="tt-card-title">Fixed Intercity & Airport Routes</div></div>
        <div className="tt-table-wrapper">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Route Destination</th>
                <th>Distance</th>
                <th>Est. Time</th>
                <th>Business Sedan</th>
                <th>Business Van</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((r, idx) => (
                <tr key={r.id ?? idx}>
                  <td><strong>{r.route}</strong></td>
                  <td>{r.dist}</td>
                  <td>{r.time}</td>
                  <td><strong style={{ color: "#8b6a2b" }}>{r.sedan}</strong></td>
                  <td><strong>{r.van}</strong></td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button type="button" className="tt-btn tt-btn-outline tt-btn-sm" onClick={() => setEditing({ ...r })}>Edit</button>
                      {r.id && <button type="button" className="tt-btn tt-btn-danger tt-btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="tt-card">
        <div className="tt-card-header"><div className="tt-card-title">Cross-Border Surcharges & Add-on Extras</div></div>
        <div className="tt-card-body" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          <div style={{ background: "#fbf8f2", padding: 14, borderRadius: 8, border: "1px solid #e5e5ea" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#6e6e73" }}>HUNGARY CROSS-BORDER</div>
            <div style={{ fontSize: "1.35rem", fontWeight: 700, margin: "4px 0" }}>+ &euro;80.00</div>
            <p style={{ fontSize: "0.8rem", color: "#4b5560", margin: 0 }}>Matrica highway toll, vignette & border compliance</p>
          </div>
          <div style={{ background: "#fbf8f2", padding: 14, borderRadius: 8, border: "1px solid #e5e5ea" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#6e6e73" }}>CENTRAL EUROPE CROSS-BORDER</div>
            <div style={{ fontSize: "1.35rem", fontWeight: 700, margin: "4px 0" }}>+ &euro;15.00</div>
            <p style={{ fontSize: "0.8rem", color: "#4b5560", margin: 0 }}>Slovakia, Czechia, Germany, Slovenia, Italy, Switzerland</p>
          </div>
          <div style={{ background: "#fbf8f2", padding: 14, borderRadius: 8, border: "1px solid #e5e5ea" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#6e6e73" }}>CHILD / BABY SEAT</div>
            <div style={{ fontSize: "1.35rem", fontWeight: 700, margin: "4px 0" }}>&euro;10.00 / seat</div>
            <p style={{ fontSize: "0.8rem", color: "#4b5560", margin: 0 }}>ECE R44/04 certified infant, toddler & booster seats</p>
          </div>
          <div style={{ background: "#fbf8f2", padding: 14, borderRadius: 8, border: "1px solid #e5e5ea" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#6e6e73" }}>PROMO CODE</div>
            <div style={{ fontSize: "1.35rem", fontWeight: 700, margin: "4px 0" }}>WELCOME10 (-10%)</div>
            <p style={{ fontSize: "0.8rem", color: "#4b5560", margin: 0 }}>10% discount on base vehicle fare</p>
          </div>
        </div>
      </div>

      {editing && (
        <div className="tt-modal-backdrop" onClick={() => setEditing(null)}>
          <div className="tt-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="tt-modal-header">
              <h3 style={{ color: "#fff" }}>{editing.id ? "Edit Route" : "New Route"}</h3>
              <button type="button" className="tt-modal-close" onClick={() => setEditing(null)}>×</button>
            </div>
            <div className="tt-modal-body">
              <div className="tt-form-group"><label className="tt-label">Route Label</label><input className="tt-input" value={editing.route} onChange={(e) => setEditing({ ...editing, route: e.target.value })} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="tt-form-group"><label className="tt-label">Distance</label><input className="tt-input" value={editing.dist} onChange={(e) => setEditing({ ...editing, dist: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Est. Time</label><input className="tt-input" value={editing.time} onChange={(e) => setEditing({ ...editing, time: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Sedan Price</label><input className="tt-input" value={editing.sedan} onChange={(e) => setEditing({ ...editing, sedan: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Van Price</label><input className="tt-input" value={editing.van} onChange={(e) => setEditing({ ...editing, van: e.target.value })} /></div>
              </div>
            </div>
            <div className="tt-modal-footer">
              <button type="button" className="tt-btn tt-btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="button" className="tt-btn tt-btn-gold" onClick={handleSave}>Save Route</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
