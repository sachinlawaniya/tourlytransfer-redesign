import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAdminSession, hasAdminPermission } from "@/lib/admin-auth";
import { getBookingStats } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login/");
  if (!hasAdminPermission(session, "dashboard")) {
    return (
      <AdminShell user={session} title="Access Denied">
        <div className="tt-alert tt-alert-danger">You do not have permission to view the dashboard.</div>
      </AdminShell>
    );
  }

  const stats = await getBookingStats();

  return (
    <AdminShell user={session} title="Executive Dashboard">
      <div className="tt-page-header">
        <div>
          <h1>Executive Dashboard</h1>
          <p>Real-time booking telemetry, revenue metrics, and dispatch operations.</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link href="/admin/bookings/" className="tt-btn tt-btn-gold">
            Manage Bookings
          </Link>
          <Link href="/admin/blogs/" className="tt-btn tt-btn-outline">
            New Blog Post
          </Link>
        </div>
      </div>

      <div className="tt-kpi-grid">
        <div className="tt-kpi-card">
          <div>
            <div className="tt-kpi-label">Total Bookings</div>
            <div className="tt-kpi-value">{stats.total_count}</div>
            <div className="tt-kpi-sub">{stats.paid_count} verified paid / confirmed</div>
          </div>
        </div>
        <div className="tt-kpi-card">
          <div>
            <div className="tt-kpi-label">Recorded Volume</div>
            <div className="tt-kpi-value">&euro;{stats.total_revenue.toFixed(2)}</div>
            <div className="tt-kpi-sub">Total transfer value logged</div>
          </div>
        </div>
        <div className="tt-kpi-card">
          <div>
            <div className="tt-kpi-label">Airport Transfers</div>
            <div className="tt-kpi-value">{stats.airport_count}</div>
            <div className="tt-kpi-sub">Vienna Airport (VIE) routes</div>
          </div>
        </div>
        <div className="tt-kpi-card">
          <div>
            <div className="tt-kpi-label">City-to-City / Day Trips</div>
            <div className="tt-kpi-value">{stats.intercity_count}</div>
            <div className="tt-kpi-sub">Bratislava, Budapest, Prague</div>
          </div>
        </div>
      </div>

      <div className="tt-card">
        <div className="tt-card-header">
          <div>
            <div className="tt-card-title">Recent Chauffeur Bookings</div>
            <div className="tt-card-subtitle">Latest requests received through the online booking system</div>
          </div>
          <Link href="/admin/bookings/" className="tt-btn tt-btn-outline tt-btn-sm">
            View All ({stats.total_count}) →
          </Link>
        </div>
        <div className="tt-table-wrapper">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Passenger</th>
                <th>Route</th>
                <th>Date & Time</th>
                <th>Vehicle</th>
                <th>Price</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: 32, color: "var(--tt-text-muted)" }}>
                    No bookings recorded yet.
                  </td>
                </tr>
              ) : (
                stats.recent_bookings.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.name}</strong>
                      <div style={{ fontSize: "0.76rem", color: "var(--tt-text-muted)" }}>
                        {b.phone || b.email || "No direct contact"}
                      </div>
                    </td>
                    <td>
                      <div style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {b.pickup} → {b.dropoff}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "var(--tt-gold-dark)" }}>{b.service}</div>
                    </td>
                    <td>
                      <div>{b.date || "-"}</div>
                      <div style={{ fontSize: "0.76rem", color: "var(--tt-text-muted)" }}>{b.time}</div>
                    </td>
                    <td>{b.vehicle}</td>
                    <td><strong>&euro;{b.price.toFixed(2)}</strong></td>
                    <td>
                      <span
                        className={`tt-badge ${
                          b.status === "PAID" || b.status === "CONFIRMED"
                            ? "tt-badge-paid"
                            : b.status === "PENDING"
                              ? "tt-badge-pending"
                              : "tt-badge-new"
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Link href={`/admin/bookings/?highlight=${encodeURIComponent(b.id)}`} className="tt-btn tt-btn-outline tt-btn-sm">
                        Details →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 18 }}>
        <div className="tt-card" style={{ marginBottom: 0 }}>
          <div className="tt-card-header"><div className="tt-card-title">Website Content & Pages</div></div>
          <div className="tt-card-body">
            <p style={{ fontSize: "0.86rem", color: "var(--tt-text-secondary)", marginBottom: 14 }}>
              Edit headings, paragraphs, and translations for all 6 languages across the website.
            </p>
            <Link href="/admin/cms/" className="tt-btn tt-btn-navy tt-btn-sm">Open Page Editor →</Link>
          </div>
        </div>
        <div className="tt-card" style={{ marginBottom: 0 }}>
          <div className="tt-card-header"><div className="tt-card-title">Blog CMS & SEO Hub</div></div>
          <div className="tt-card-body">
            <p style={{ fontSize: "0.86rem", color: "var(--tt-text-secondary)", marginBottom: 14 }}>
              Publish luxury travel guides and manage Google SERP snippets with database sync.
            </p>
            <Link href="/admin/blogs/" className="tt-btn tt-btn-gold tt-btn-sm">Open Blog Manager →</Link>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
