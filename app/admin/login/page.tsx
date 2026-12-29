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
        <div className="tt-login-mark-wrap">
          <div className="tt-brand-mark" aria-hidden="true">
            T<span>T</span>
          </div>
        </div>
        <div className="tt-login-logo">
          Tourly<span>Transfer</span>
        </div>
        <div className="tt-login-sub">EXECUTIVE MANAGEMENT CONSOLE</div>

        {error && (
          <div
            className="tt-alert tt-alert-danger"
            style={{ textAlign: "left", marginBottom: "1.25rem" }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ textAlign: "left" }}>
          <div className="tt-form-group">
            <label className="tt-label" htmlFor="email">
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
            />
            <div className="tt-login-hint">
              Or leave blank and enter master password below.
            </div>
          </div>

          <div className="tt-form-group">
            <label className="tt-label" htmlFor="password">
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
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="tt-btn tt-btn-gold"
            style={{ width: "100%", marginTop: 10, height: 46, fontSize: "0.92rem" }}
          >
            {loading ? "Signing In..." : "Sign In to Portal →"}
          </button>
        </form>

        <div className="tt-login-foot">
          &copy; {new Date().getFullYear()} TourlyTransfer Vienna. Protected Enterprise Portal.
        </div>
      </div>
    </div>
  );
}
