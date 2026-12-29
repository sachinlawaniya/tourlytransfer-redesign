"use client";

import { useState } from "react";
import type { ServiceItem } from "@/lib/admin-data";

export function ServicesView({ initialServices }: { initialServices: ServiceItem[] }) {
  const [services, setServices] = useState(initialServices);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [inclusionsText, setInclusionsText] = useState("");
  const [notice, setNotice] = useState("");

  const openNew = () => {
    setEditing({
      id: "",
      name: "",
      slug: "",
      category: "AIRPORT",
      base_price: "€65.00",
      pricing_type: "Fixed Price",
      summary: "",
      inclusions: [],
      status: "PUBLISHED",
    });
    setInclusionsText("");
  };

  const openEdit = (s: ServiceItem) => {
    setEditing({ ...s });
    setInclusionsText((s.inclusions || []).join("\n"));
  };

  const handleSave = async () => {
    if (!editing || !editing.name.trim()) return;
    const res = await fetch("/api/admin/services/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editing,
        inclusions: inclusionsText.split(/\r?\n/).map((x) => x.trim()).filter(Boolean),
      }),
    });
    const data = (await res.json()) as { services?: ServiceItem[] };
    if (res.ok && data.services) {
      setServices(data.services);
      setEditing(null);
      setNotice("Service saved.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this service?")) return;
    const res = await fetch(`/api/admin/services/?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setServices((prev) => prev.filter((s) => s.id !== id));
      setNotice("Service deleted.");
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Services & Transfers ({services.length})</h1>
          <p>Manage airport transfers, chauffeur packages, and service inclusions.</p>
        </div>
        <button type="button" className="tt-btn tt-btn-gold" onClick={openNew}>+ Add Service</button>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}

      <div className="tt-card">
        <div className="tt-table-wrapper">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Service Name</th>
                <th>Category</th>
                <th>Base Price</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    <div style={{ fontSize: "0.76rem", color: "var(--tt-text-muted)", maxWidth: 420 }}>{s.summary}</div>
                  </td>
                  <td><span className="tt-badge tt-badge-gold">{s.category}</span></td>
                  <td><strong>{s.base_price}</strong><div style={{ fontSize: "0.74rem", color: "var(--tt-text-muted)" }}>{s.pricing_type}</div></td>
                  <td><span className="tt-badge tt-badge-paid">{s.status}</span></td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button type="button" className="tt-btn tt-btn-outline tt-btn-sm" onClick={() => openEdit(s)}>Edit</button>
                      <button type="button" className="tt-btn tt-btn-danger tt-btn-sm" onClick={() => handleDelete(s.id)}>Delete</button>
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
              <h3 style={{ color: "#fff" }}>{editing.id ? "Edit Service" : "New Service"}</h3>
              <button type="button" className="tt-modal-close" onClick={() => setEditing(null)}>×</button>
            </div>
            <div className="tt-modal-body">
              <div className="tt-form-group"><label className="tt-label">Service Name</label><input className="tt-input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="tt-form-group"><label className="tt-label">Slug</label><input className="tt-input" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Category</label><input className="tt-input" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Base Price</label><input className="tt-input" value={editing.base_price} onChange={(e) => setEditing({ ...editing, base_price: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Pricing Type</label><input className="tt-input" value={editing.pricing_type} onChange={(e) => setEditing({ ...editing, pricing_type: e.target.value })} /></div>
              </div>
              <div className="tt-form-group"><label className="tt-label">Summary</label><textarea className="tt-textarea" value={editing.summary} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} /></div>
              <div className="tt-form-group"><label className="tt-label">Inclusions (one per line)</label><textarea className="tt-textarea" value={inclusionsText} onChange={(e) => setInclusionsText(e.target.value)} /></div>
            </div>
            <div className="tt-modal-footer">
              <button type="button" className="tt-btn tt-btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="button" className="tt-btn tt-btn-gold" onClick={handleSave}>Save Service</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
