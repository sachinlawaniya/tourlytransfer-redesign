"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

export interface ClientAdminUser {
  userId: string;
  name: string;
  email: string;
  role: string;
  permissions: string[];
}

const NAV_ITEMS: Array<{ perm: string; href: string; label: string; group: "main" | "security" }> = [
  { perm: "dashboard", href: "/admin/dashboard", label: "Dashboard", group: "main" },
  { perm: "bookings", href: "/admin/bookings", label: "Bookings", group: "main" },
  { perm: "enquiries", href: "/admin/enquiries", label: "Enquiries", group: "main" },
  { perm: "fleet", href: "/admin/fleet", label: "Fleet Management", group: "main" },
  { perm: "services", href: "/admin/services", label: "Services", group: "main" },
  { perm: "pricing", href: "/admin/pricing", label: "Day Trips & Pricing", group: "main" },
  { perm: "blogs", href: "/admin/blogs", label: "Blog CMS", group: "main" },
  { perm: "cms", href: "/admin/cms", label: "Website Content", group: "main" },
  { perm: "media", href: "/admin/media", label: "Media Library", group: "main" },
  { perm: "reviews", href: "/admin/reviews", label: "Google Reviews", group: "main" },
  { perm: "translations", href: "/admin/translations", label: "Translations (6)", group: "main" },
  { perm: "seo", href: "/admin/seo", label: "SEO & Sitemap", group: "main" },
  { perm: "users", href: "/admin/users", label: "Admin Users", group: "security" },
  { perm: "settings", href: "/admin/settings", label: "Settings", group: "security" },
];

export function AdminShell({
  user,
  title,
  children,
}: {
  user: ClientAdminUser;
  title: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clock, setClock] = useState("");

  useEffect(() => {
    const update = () => setClock(new Date().toUTCString().replace("GMT", "UTC"));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  const can = (perm: string) =>
    user.role === "SUPER_ADMIN" ||
    user.permissions.includes("*") ||
    user.permissions.includes(perm);

  const mainLinks = NAV_ITEMS.filter((i) => i.group === "main" && can(i.perm));
  const secLinks = NAV_ITEMS.filter((i) => i.group === "security" && can(i.perm));

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout/", { method: "POST" });
    router.push("/admin/login/");
    router.refresh();
  };

  return (
    <div className="tt-admin-shell">
      <div
        className={`tt-sidebar-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />
      <aside className={`tt-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="tt-sidebar-header">
          <Link href="/admin/dashboard/" className="tt-sidebar-brand">
            <div className="tt-brand-mark" aria-hidden="true">
              T<span>T</span>
            </div>
            <div>
              <span className="tt-sidebar-title">
                Tourly<em>Transfer</em>
              </span>
              <span className="tt-sidebar-sub">EXECUTIVE CONSOLE</span>
            </div>
          </Link>
        </div>

        <nav className="tt-sidebar-nav">
          <div className="tt-nav-section-label">MANAGEMENT</div>
          {mainLinks.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={`${item.href}/`}
                className={`tt-nav-link ${active ? "active" : ""}`}
                onClick={() => setSidebarOpen(false)}
              >
                <span>{item.label}</span>
              </Link>
            );
          })}

          {secLinks.length > 0 && (
            <>
              <div className="tt-nav-section-label" style={{ marginTop: 14 }}>
                SECURITY & PORTAL
              </div>
              {secLinks.map((item) => {
                const active = pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={`${item.href}/`}
                    className={`tt-nav-link ${active ? "active" : ""}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        <div className="tt-sidebar-footer">
          <div className="tt-user-card">
            <div className="tt-user-avatar">{user.name.slice(0, 1).toUpperCase()}</div>
            <div style={{ minWidth: 0 }}>
              <span className="tt-user-name">{user.name}</span>
              <span className="tt-user-role-badge">{user.role.replace(/_/g, " ")}</span>
            </div>
          </div>
          <button type="button" className="tt-logout-btn" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      <main className="tt-main-area">
        <header className="tt-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              type="button"
              className="tt-menu-toggle"
              aria-label="Toggle navigation"
              onClick={() => setSidebarOpen((v) => !v)}
            >
              ☰
            </button>
            <strong className="tt-topbar-title">{title}</strong>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span className="tt-topbar-clock">{clock}</span>
            <Link href="/" className="tt-btn tt-btn-outline tt-btn-sm" target="_blank">
              View Live Site ↗
            </Link>
          </div>
        </header>

        <div className="tt-content">{children}</div>
      </main>
    </div>
  );
}
