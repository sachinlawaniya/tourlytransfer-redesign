"use client";

import { useMemo, useState } from "react";
import type { EnquiryRecord } from "@/lib/booking-common";

export function EnquiriesView({ initialEnquiries }: { initialEnquiries: EnquiryRecord[] }) {
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState<EnquiryRecord | null>(null);
  const [editStatus, setEditStatus] = useState("NEW");
  const [editQuote, setEditQuote] = useState("0");
  const [editNotes, setEditNotes] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      const okStatus = statusFilter === "ALL" || e.status.toUpperCase() === statusFilter;
      const hay = `${e.reference} ${e.name} ${e.email} ${e.route} ${e.service}`.toLowerCase();
      return okStatus && (!q || hay.includes(q));
    });
  }, [enquiries, search, statusFilter]);

  const openModal = (enq: EnquiryRecord) => {
    setSelected(enq);
    setEditStatus(enq.status || "NEW");
    setEditQuote(String(enq.quote_amount || 0));
    setEditNotes(enq.notes || "");
  };

  const handleSave = async () => {
    if (!selected) return;
    const quoteNum = Number(editQuote) || 0;
    const res = await fetch("/api/admin/enquiries/", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selected.id,
        status: editStatus,
        notes: editNotes,
        quote_amount: quoteNum,
      }),
    });
    if (res.ok) {
      setEnquiries((prev) =>
        prev.map((e) =>
          e.id === selected.id
            ? { ...e, status: editStatus, notes: editNotes, quote_amount: quoteNum }
            : e
        )
      );
      setSelected(null);
      setNotice("Enquiry updated successfully in database.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this enquiry permanently?")) return;
    const res = await fetch(`/api/admin/enquiries/?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
      setNotice("Enquiry deleted permanently.");
    }
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Customer Enquiries & Custom Tour Requests ({enquiries.length})</h1>
          <p>Track incoming bespoke itinerary inquiries, review quotes, and manage customer communications.</p>
        </div>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}

      <div className="tt-filter-bar">
        <input
          type="text"
          placeholder="Search by customer name, email, route, or reference..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: 280, flex: 1 }}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">ALL</option>
          <option value="NEW">NEW</option>
          <option value="IN_REVIEW">IN_REVIEW</option>
          <option value="QUOTED">QUOTED</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
      </div>

      <div className="tt-card">
        <div className="tt-table-wrapper">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Customer & Contact</th>
                <th>Trip / Service</th>
                <th>Date & Pax</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--tt-text-muted)" }}>
                    No enquiries recorded.
                  </td>
                </tr>
              ) : (
                filtered.map((enq) => (
                  <tr key={enq.id}>
                    <td>
                      <strong>{enq.reference}</strong>
                      <div style={{ fontSize: "0.74rem", color: "var(--tt-text-muted)" }}>{enq.created_at}</div>
                    </td>
                    <td>
                      <strong>{enq.name}</strong>
                      <div style={{ fontSize: "0.78rem", color: "var(--tt-text-secondary)" }}>{enq.email}</div>
                      <div style={{ fontSize: "0.74rem", color: "var(--tt-text-muted)" }}>{enq.phone}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{enq.service}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--tt-text-secondary)", maxWidth: 280 }}>{enq.route}</div>
                      <div style={{ fontSize: "0.74rem", color: "var(--tt-gold-dark)" }}>{enq.vehicle}</div>
                    </td>
                    <td>
                      <div>{enq.date}</div>
                      <div style={{ fontSize: "0.74rem", color: "var(--tt-text-muted)" }}>{enq.time} • {enq.pax} Guests</div>
                      {enq.quote_amount > 0 && (
                        <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#1b5e32" }}>
                          &euro;{enq.quote_amount.toFixed(2)}
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`tt-badge ${
                          enq.status === "CONFIRMED"
                            ? "tt-badge-paid"
                            : enq.status === "NEW"
                              ? "tt-badge-new"
                              : "tt-badge-gold"
                        }`}
                      >
                        {enq.status}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 6 }}>
                        <button type="button" className="tt-btn tt-btn-navy tt-btn-sm" onClick={() => openModal(enq)}>
                          Manage
                        </button>
                        <button type="button" className="tt-btn tt-btn-danger tt-btn-sm" onClick={() => handleDelete(enq.id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="tt-modal-backdrop" onClick={() => setSelected(null)}>
          <div className="tt-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="tt-modal-header">
              <h3 style={{ color: "#fff" }}>Enquiry {selected.reference}</h3>
              <button type="button" className="tt-modal-close" onClick={() => setSelected(null)}>×</button>
            </div>
            <div className="tt-modal-body">
              <div className="tt-inset-box" style={{ marginBottom: 16, fontSize: "0.85rem" }}>
                <div><strong>Customer:</strong> {selected.name}</div>
                <div><strong>Email:</strong> {selected.email}</div>
                <div><strong>Phone:</strong> {selected.phone}</div>
                <div><strong>Route:</strong> {selected.route}</div>
                <div><strong>Vehicle:</strong> {selected.vehicle}</div>
              </div>
              <div className="tt-form-group">
                <label className="tt-label">Status</label>
                <select className="tt-select" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                  <option value="NEW">NEW</option>
                  <option value="IN_REVIEW">IN_REVIEW</option>
                  <option value="QUOTED">QUOTED</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <div className="tt-form-group">
                <label className="tt-label">Quote Amount (EUR)</label>
                <input type="number" step="0.01" className="tt-input" value={editQuote} onChange={(e) => setEditQuote(e.target.value)} />
              </div>
              <div className="tt-form-group">
                <label className="tt-label">Internal Concierge Notes</label>
                <textarea className="tt-textarea" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
              </div>
            </div>
            <div className="tt-modal-footer">
              <button type="button" className="tt-btn tt-btn-outline" onClick={() => setSelected(null)}>Close</button>
              <button type="button" className="tt-btn tt-btn-gold" onClick={handleSave}>Save Enquiry</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
