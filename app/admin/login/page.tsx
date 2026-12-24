"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; redirectTo?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Login failed.");
        setLoading(false);
        return;
      }
      router.push(`${data.redirectTo || "/admin/dashboard"}/`);
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  return (
    <div className="tt-login-page">
      <div className="tt-login-card">
        <div className="tt-login-logo">
          Tourly<span>Transfer</span>
        </div>
        <div className="tt-login-sub">EXECUTIVE MANAGEMENT CONSOLE</div>

        {error && (
          <div
            style={{
              background: "rgba(239, 68, 68, 0.15)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              color: "#fca5a5",
              padding: "12px 14px",
              borderRadius: 8,
              fontSize: "0.85rem",
              marginBottom: "1.25rem",
              textAlign: "left",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ textAlign: "left" }}>
          <div className="tt-form-group">
            <label className="tt-label" style={{ color: "#d1d5db" }} htmlFor="email">
              Administrator Email / Username
            </label>
            <input
              id="email"
              type="text"
              className="tt-input"
              placeholder="admin@tourlytransfer.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              style={{
                background: "#1A222D",
                borderColor: "rgba(201, 163, 91, 0.3)",
                color: "#fff",
              }}
            />
            <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: 4 }}>
              Or leave blank and enter master password below.
            </div>
          </div>

          <div className="tt-form-group">
            <label className="tt-label" style={{ color: "#d1d5db" }} htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="tt-input"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              style={{
                background: "#1A222D",
                borderColor: "rgba(201, 163, 91, 0.3)",
                color: "#fff",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="tt-btn tt-btn-gold"
            style={{ width: "100%", marginTop: 10, height: 44, fontSize: "0.95rem" }}
          >
            {loading ? "Signing In..." : "Sign In to Portal →"}
          </button>
        </form>

        <div style={{ marginTop: "1.75rem", fontSize: "0.75rem", color: "#6b7280" }}>
          &copy; {new Date().getFullYear()} TourlyTransfer Vienna. Protected Enterprise Portal.
        </div>
      </div>
    </div>
  );
}
