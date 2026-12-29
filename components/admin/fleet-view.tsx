"use client";

import { useState } from "react";
import type { FleetItem } from "@/lib/admin-data";

export function FleetView({ initialFleet }: { initialFleet: FleetItem[] }) {
  const [fleet, setFleet] = useState(initialFleet);
  const [cat, setCat] = useState("ALL");
  const [editing, setEditing] = useState<FleetItem | null>(null);
  const [featuresText, setFeaturesText] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = fleet.filter((v) => cat === "ALL" || v.category === cat);

  const openNew = () => {
    setEditing({
      id: "",
      name: "",
      category: "SEDANS",
      badge: "Executive Class",
      passengers: 3,
      luggage: 2,
      image: "assets/s-class.webp",
      description: "",
      features: [],
      status: "ACTIVE",
    });
    setFeaturesText("");
  };

  const openEdit = (v: FleetItem) => {
    setEditing({ ...v });
    setFeaturesText((v.features || []).join("\n"));
  };

  const handleSave = async () => {
    if (!editing || !editing.name.trim()) return;
    const payload: FleetItem = {
      ...editing,
      features: featuresText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
    };
    const res = await fetch("/api/admin/fleet/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean; fleet?: FleetItem[] };
    if (res.ok && data.fleet) {
      setFleet(data.fleet);
      setEditing(null);
      setNotice("Vehicle saved to database.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this vehicle from fleet?")) return;
    const res = await fetch(`/api/admin/fleet/?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setFleet((prev) => prev.filter((v) => v.id !== id));
      setNotice("Vehicle removed.");
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Luxury Fleet & Vehicle Specifications ({fleet.length})</h1>
          <p>Configure Mercedes-Benz fleet tiers, guest capacities, and onboard amenities.</p>
        </div>
        <button type="button" className="tt-btn tt-btn-gold" onClick={openNew}>
          + Add Vehicle
        </button>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}

      <div className="tt-filter-bar">
        <div style={{ display: "flex", gap: 8 }}>
          {["ALL", "SEDANS", "VANS", "MINIBUSES"].map((c) => (
            <button
              key={c}
              type="button"
              className={`tt-btn tt-btn-sm ${cat === c ? "tt-btn-gold" : "tt-btn-outline"}`}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 18 }}>
        {filtered.map((v) => (
          <div key={v.id} className="tt-card" style={{ marginBottom: 0, display: "flex", flexDirection: "column" }}>
            <div style={{ height: 180, background: "var(--tt-ink-soft)", position: "relative", overflow: "hidden" }}>
              <img
                src={`/${v.image.replace(/^\/+/, "").replace(/_/g, "-")}`}
                alt={v.name}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/assets/s-class.webp"; }}
              />
              <span className="tt-badge tt-badge-gold" style={{ position: "absolute", top: 10, left: 10, background: "var(--tt-ink-deep)", color: "var(--tt-sky-soft)", borderColor: "#478bc5" }}>
                {v.badge}
              </span>
            </div>
            <div className="tt-card-body" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <h3 style={{ fontSize: "1.25rem", marginBottom: 6 }}>{v.name}</h3>
              <div style={{ fontSize: "0.82rem", color: "var(--tt-text-muted)", marginBottom: 10 }}>
                {v.passengers} Guests · {v.luggage} Bags · {v.status}
              </div>
              <p style={{ fontSize: "0.82rem", color: "var(--tt-text-secondary)", flex: 1, marginBottom: 12 }}>{v.description}</p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="tt-btn tt-btn-outline tt-btn-sm" onClick={() => openEdit(v)}>Edit</button>
                <button type="button" className="tt-btn tt-btn-danger tt-btn-sm" onClick={() => handleDelete(v.id)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="tt-modal-backdrop" onClick={() => setEditing(null)}>
          <div className="tt-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="tt-modal-header">
              <h3 style={{ color: "#fff" }}>{editing.id ? "Edit Vehicle" : "Add Vehicle"}</h3>
              <button type="button" className="tt-modal-close" onClick={() => setEditing(null)}>×</button>
            </div>
            <div className="tt-modal-body">
              <div className="tt-form-group"><label className="tt-label">Vehicle Name</label><input className="tt-input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="tt-form-group"><label className="tt-label">Category</label>
                  <select className="tt-select" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
                    <option value="SEDANS">SEDANS</option>
                    <option value="VANS">VANS</option>
                    <option value="MINIBUSES">MINIBUSES</option>
                  </select>
                </div>
                <div className="tt-form-group"><label className="tt-label">Badge</label><input className="tt-input" value={editing.badge} onChange={(e) => setEditing({ ...editing, badge: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Max Passengers</label><input type="number" className="tt-input" value={editing.passengers} onChange={(e) => setEditing({ ...editing, passengers: Number(e.target.value) })} /></div>
                <div className="tt-form-group"><label className="tt-label">Max Luggage</label><input type="number" className="tt-input" value={editing.luggage} onChange={(e) => setEditing({ ...editing, luggage: Number(e.target.value) })} /></div>
              </div>
              <div className="tt-form-group"><label className="tt-label">Image Path</label><input className="tt-input" value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value })} /></div>
              <div className="tt-form-group"><label className="tt-label">Description</label><textarea className="tt-textarea" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
              <div className="tt-form-group"><label className="tt-label">Features (one per line)</label><textarea className="tt-textarea" value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} /></div>
            </div>
            <div className="tt-modal-footer">
              <button type="button" className="tt-btn tt-btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="button" className="tt-btn tt-btn-gold" onClick={handleSave}>Save Vehicle</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
