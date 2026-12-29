import { AdminShell } from "@/components/admin/admin-shell";
import { getPortalTelemetry } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await requireAdminPage("settings");
  const telemetry = await getPortalTelemetry();

  return (
    <AdminShell user={session} title="Portal Settings">
      <div className="tt-page-header">
        <div>
          <h1>Portal Settings & Security</h1>
          <p>Database connectivity, Stripe payment configuration, dispatch notifications, and revision archives.</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 18 }}>
        <div className="tt-card" style={{ marginBottom: 0 }}>
          <div className="tt-card-header"><div className="tt-card-title">Database Engine Status</div></div>
          <div className="tt-card-body">
            <div style={{ marginBottom: 12 }}>
              <span className={`tt-badge ${telemetry.dbConnected ? "tt-badge-paid" : "tt-badge-pending"}`}>
                {telemetry.dbConnected ? "✓ MariaDB Connected" : "Local JSON Fallback Active"}
              </span>
            </div>
            <div style={{ fontSize: "0.85rem", color: "var(--tt-text-secondary)" }}>
              <div><strong>Host:</strong> {telemetry.dbHost}</div>
              <div><strong>Database:</strong> {telemetry.dbName}</div>
              <div><strong>Archived Backups:</strong> {telemetry.backupCount} snapshots</div>
            </div>
          </div>
        </div>

        <div className="tt-card" style={{ marginBottom: 0 }}>
          <div className="tt-card-header"><div className="tt-card-title">Payments & Dispatch Notifications</div></div>
          <div className="tt-card-body">
            <div style={{ fontSize: "0.85rem", color: "var(--tt-text-secondary)", display: "grid", gap: 8 }}>
              <div>
                <strong>Dispatch Inbox:</strong> {telemetry.notifyEmail}
              </div>
              <div>
                <strong>Stripe Checkout:</strong>{" "}
                <span className={`tt-badge ${telemetry.stripeConfigured ? "tt-badge-paid" : "tt-badge-pending"}`}>
                  {telemetry.stripeConfigured ? "Configured" : "Request-only fallback (no STRIPE_SECRET_KEY)"}
                </span>
              </div>
              <div>
                <strong>Stripe Webhook:</strong>{" "}
                <span className={`tt-badge ${telemetry.webhookConfigured ? "tt-badge-paid" : "tt-badge-pending"}`}>
                  {telemetry.webhookConfigured ? "Configured" : "Not configured"}
                </span>
              </div>
              <div>
                <strong>SMTP Mailer:</strong>{" "}
                <span className={`tt-badge ${telemetry.smtpConfigured ? "tt-badge-paid" : "tt-badge-pending"}`}>
                  {telemetry.smtpConfigured ? "Active" : "Set SMTP_HOST in .env.local to send email"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
