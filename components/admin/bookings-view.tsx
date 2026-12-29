"use client";

import { useMemo, useState } from "react";
import type { BookingRecord } from "@/lib/admin-data";

export function BookingsView({ initialBookings }: { initialBookings: BookingRecord[] }) {
  const [bookings, setBookings] = useState(initialBookings);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState<BookingRecord | null>(null);
  const [editStatus, setEditStatus] = useState("NEW");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchStatus = statusFilter === "ALL" || b.status.toUpperCase() === statusFilter;
      const hay = `${b.id} ${b.name} ${b.email} ${b.phone} ${b.pickup} ${b.dropoff} ${b.vehicle} ${b.service}`.toLowerCase();
      return matchStatus && (!q || hay.includes(q));
    });
  }, [bookings, search, statusFilter]);

  const openDetail = (b: BookingRecord) => {
    setSelected(b);
    setEditStatus(b.status || "NEW");
    setEditNotes(b.admin_notes || "");
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    const res = await fetch("/api/admin/bookings/", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selected.id, status: editStatus, admin_notes: editNotes }),
    });
    setSaving(false);
    if (res.ok) {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === selected.id ? { ...b, status: editStatus, admin_notes: editNotes } : b
        )
      );
      setSelected(null);
      setNotice("Booking status and notes saved.");
    }
  };

  const exportCsv = () => {
    const headers = ["ID", "Name", "Email", "Phone", "Service", "Vehicle", "Pickup", "Dropoff", "Date", "Time", "Price", "Status"];
    const rows = filtered.map((b) =>
      [b.id, b.name, b.email, b.phone, b.service, b.vehicle, b.pickup, b.dropoff, b.date, b.time, b.price.toFixed(2), b.status]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tourlytransfer-bookings.csv";
    a.click();
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Transfer Bookings & Telemetry ({bookings.length})</h1>
          <p>Complete directory of all customer transfer orders, route details, and payment statuses.</p>
        </div>
        <button type="button" className="tt-btn tt-btn-gold" onClick={exportCsv}>
          Export CSV
        </button>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}

      <div className="tt-filter-bar">
        <input
          type="text"
          placeholder="Search by name, phone, email, route..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: 280, flex: 1 }}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses ({bookings.length})</option>
          <option value="PAID">Paid Only</option>
          <option value="PENDING">Checkout / Pending</option>
          <option value="NEW">New Requests</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="tt-card">
        <div className="tt-table-wrapper">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Booking Ref / Date</th>
                <th>Passenger</th>
                <th>Journey Itinerary</th>
                <th>Vehicle & Service</th>
                <th>Amount</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: 32, color: "var(--tt-text-muted)" }}>
                    No bookings match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: "0.78rem" }}>{b.id.slice(0, 16)}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--tt-text-muted)" }}>
                        {b.date ? `${b.date} ${b.time}` : b.recorded_at.slice(0, 10)}
                      </div>
                    </td>
                    <td>
                      <strong>{b.name}</strong>
                      <div style={{ fontSize: "0.76rem", color: "var(--tt-text-secondary)" }}>{b.phone || "No phone"}</div>
                      {b.email && <div style={{ fontSize: "0.74rem", color: "var(--tt-text-muted)" }}>{b.email}</div>}
                    </td>
                    <td>
                      <div style={{ maxWidth: 260, fontSize: "0.82rem" }}>
                        <strong>From:</strong> {b.pickup}
                        <br />
                        <strong>To:</strong> {b.dropoff}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{b.vehicle}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--tt-gold-dark)" }}>{b.service}</div>
                    </td>
                    <td><strong>&euro;{b.price.toFixed(2)}</strong></td>
                    <td>
                      <span
                        className={`tt-badge ${
                          b.status === "PAID" || b.status === "CONFIRMED"
                            ? "tt-badge-paid"
                            : b.status === "PENDING"
                              ? "tt-badge-pending"
                              : b.status === "CANCELLED"
                                ? "tt-badge-danger"
                                : "tt-badge-new"
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button type="button" className="tt-btn tt-btn-navy tt-btn-sm" onClick={() => openDetail(b)}>
                        Details →
                      </button>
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
              <div>
                <div style={{ fontSize: "0.7rem", color: "var(--tt-sky)", fontWeight: 700, letterSpacing: "0.1em" }}>TRANSFER SPECIFICATIONS</div>
                <h3 style={{ color: "#f4faff", fontSize: "1.3rem" }}>{selected.name}</h3>
              </div>
              <button type="button" className="tt-modal-close" onClick={() => setSelected(null)}>×</button>
            </div>
            <div className="tt-modal-body">
              <div className="tt-inset-box" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: "0.72rem", color: "var(--tt-text-muted)", fontWeight: 700, letterSpacing: "0.06em" }}>FIXED PRICE QUOTE</div>
                  <div style={{ fontSize: "1.6rem", fontWeight: 700 }}>&euro;{selected.price.toFixed(2)}</div>
                </div>
                <span className="tt-badge tt-badge-gold">{selected.status}</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16, fontSize: "0.85rem" }}>
                <div><strong>Pickup:</strong><br />{selected.pickup}</div>
                <div><strong>Drop-off:</strong><br />{selected.dropoff}</div>
                <div><strong>Date & Time:</strong><br />{selected.date || "TBD"} {selected.time}</div>
                <div><strong>Vehicle:</strong><br />{selected.vehicle}</div>
                <div><strong>Phone:</strong><br />{selected.phone || "-"}</div>
                <div><strong>Email:</strong><br />{selected.email || "-"}</div>
                <div><strong>Flight:</strong><br />{selected.flight || "None"}</div>
                <div><strong>Pax / Bags:</strong><br />{selected.passengers} pax / {selected.luggage} bags</div>
              </div>

              {selected.luggageNotes && (
                <div style={{ fontSize: "0.83rem", marginBottom: 12 }}>
                  <strong>Notes:</strong> {selected.luggageNotes}
                </div>
              )}

              <div className="tt-form-group">
                <label className="tt-label">Update Status</label>
                <select className="tt-select" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                  <option value="NEW">NEW</option>
                  <option value="PENDING">PENDING</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="PAID">PAID</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
              <div className="tt-form-group">
                <label className="tt-label">Admin Dispatch Notes</label>
                <textarea className="tt-textarea" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
              </div>
            </div>
            <div className="tt-modal-footer">
              <button type="button" className="tt-btn tt-btn-outline" onClick={() => setSelected(null)}>Close</button>
              <button type="button" className="tt-btn tt-btn-gold" disabled={saving} onClick={handleSave}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
