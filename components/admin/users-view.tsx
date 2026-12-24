"use client";

import { useState } from "react";

interface SafeAdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  lastLogin: string | null;
}

export function UsersView({
  initialUsers,
  permissionsCatalog,
  rolePresets,
}: {
  initialUsers: SafeAdminUser[];
  permissionsCatalog: Record<string, { label: string; desc: string; group: string }>;
  rolePresets: Record<string, { label: string; desc: string; permissions: string[] }>;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [editing, setEditing] = useState<{
    id?: string;
    name: string;
    email: string;
    role: string;
    password: string;
    isActive: boolean;
    permissions: string[];
  } | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const openNew = () => {
    setError("");
    setEditing({
      name: "",
      email: "",
      role: "BOOKING_MANAGER",
      password: "",
      isActive: true,
      permissions: rolePresets.BOOKING_MANAGER?.permissions || ["dashboard", "bookings", "enquiries"],
    });
  };

  const openEdit = (u: SafeAdminUser) => {
    setError("");
    setEditing({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      password: "",
      isActive: u.isActive,
      permissions: u.permissions,
    });
  };

  const togglePerm = (perm: string) => {
    if (!editing) return;
    const set = new Set(editing.permissions.filter((p) => p !== "*"));
    if (set.has(perm)) set.delete(perm);
    else set.add(perm);
    setEditing({ ...editing, role: "CUSTOM", permissions: Array.from(set) });
  };

  const handleSave = async () => {
    if (!editing) return;
    setError("");
    const res = await fetch("/api/admin/users/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || "Could not save user.");
      return;
    }
    const fresh = await fetch("/api/admin/users/");
    const freshData = (await fresh.json()) as { users?: SafeAdminUser[] };
    if (freshData.users) setUsers(freshData.users);
    setEditing(null);
    setNotice("Administrator account saved.");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this administrator account?")) return;
    const res = await fetch(`/api/admin/users/?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Could not delete user.");
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== id));
    setNotice("Administrator removed.");
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Admin Users & Role-Based Permissions ({users.length})</h1>
          <p>Create administrator accounts and assign granular module permissions.</p>
        </div>
        <button type="button" className="tt-btn tt-btn-gold" onClick={openNew}>+ Add Admin User</button>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}
      {error && <div className="tt-alert tt-alert-danger">{error}</div>}

      <div className="tt-card">
        <div className="tt-table-wrapper">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Administrator</th>
                <th>Role</th>
                <th>Permissions</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong><div style={{ fontSize: "0.76rem", color: "#6e6e73" }}>{u.email}</div></td>
                  <td><span className="tt-badge tt-badge-gold">{u.role}</span></td>
                  <td style={{ fontSize: "0.78rem" }}>{u.permissions.includes("*") ? "All Modules (*)" : u.permissions.join(", ")}</td>
                  <td><span className={`tt-badge ${u.isActive ? "tt-badge-paid" : "tt-badge-danger"}`}>{u.isActive ? "ACTIVE" : "DISABLED"}</span></td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button type="button" className="tt-btn tt-btn-outline tt-btn-sm" onClick={() => openEdit(u)}>Edit</button>
                      <button type="button" className="tt-btn tt-btn-danger tt-btn-sm" onClick={() => handleDelete(u.id)}>Delete</button>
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
              <h3 style={{ color: "#fff" }}>{editing.id ? "Edit Administrator" : "New Administrator"}</h3>
              <button type="button" className="tt-modal-close" onClick={() => setEditing(null)}>×</button>
            </div>
            <div className="tt-modal-body">
              {error && <div className="tt-alert tt-alert-danger">{error}</div>}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="tt-form-group"><label className="tt-label">Full Name</label><input className="tt-input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Email</label><input type="email" className="tt-input" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></div>
                <div className="tt-form-group"><label className="tt-label">Role Preset</label>
                  <select
                    className="tt-select"
                    value={editing.role}
                    onChange={(e) => {
                      const role = e.target.value;
                      const presetPerms = rolePresets[role]?.permissions || editing.permissions;
                      setEditing({ ...editing, role, permissions: presetPerms });
                    }}
                  >
                    {Object.entries(rolePresets).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>
                <div className="tt-form-group"><label className="tt-label">{editing.id ? "New Password (optional)" : "Password (min 6 chars)"}</label><input type="password" className="tt-input" value={editing.password} onChange={(e) => setEditing({ ...editing, password: e.target.value })} /></div>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, fontSize: "0.85rem" }}>
                <input type="checkbox" checked={editing.isActive} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />
                Account Active
              </label>

              <div className="tt-label">Module Permissions</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {Object.entries(permissionsCatalog).map(([key, info]) => {
                  const checked = editing.role === "SUPER_ADMIN" || editing.permissions.includes("*") || editing.permissions.includes(key);
                  return (
                    <label key={key} style={{ display: "flex", gap: 8, fontSize: "0.8rem", background: "#fbf8f2", padding: 8, borderRadius: 6, border: "1px solid #e5e5ea" }}>
                      <input type="checkbox" checked={checked} disabled={editing.role === "SUPER_ADMIN"} onChange={() => togglePerm(key)} />
                      <span><strong>{info.label}</strong></span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="tt-modal-footer">
              <button type="button" className="tt-btn tt-btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="button" className="tt-btn tt-btn-gold" onClick={handleSave}>Save User</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
