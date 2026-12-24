import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import {
  ADMIN_PERMISSIONS,
  ADMIN_ROLE_PRESETS,
  getAdminUsers,
  hashPassword,
  saveAdminUsers,
  type AdminUserRecord,
} from "@/lib/admin-auth";

export async function GET() {
  const auth = await requireApiPermission("users");
  if ("response" in auth) return auth.response;
  const users = await getAdminUsers();
  const safeUsers = users.map(({ password_hash: _ph, ...rest }) => rest);
  return NextResponse.json({
    users: safeUsers,
    permissionsCatalog: ADMIN_PERMISSIONS,
    rolePresets: ADMIN_ROLE_PRESETS,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("users");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    password?: string;
    isActive?: boolean;
    permissions?: string[];
  };

  const name = (body.name || "").trim();
  const email = (body.email || "").trim().toLowerCase();
  const role = (body.role || "CUSTOM").trim();
  const password = body.password || "";
  const isActive = body.isActive !== false;

  if (!name) return NextResponse.json({ error: "Administrator name is required." }, { status: 400 });
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
  }

  let permissions = Array.isArray(body.permissions) ? Array.from(new Set(body.permissions)) : [];
  if (role === "SUPER_ADMIN") permissions = ["*"];
  else if (ADMIN_ROLE_PRESETS[role] && role !== "CUSTOM" && permissions.length === 0) {
    permissions = ADMIN_ROLE_PRESETS[role].permissions;
  }

  const users = await getAdminUsers();
  const duplicate = users.find((u) => u.email.toLowerCase() === email && u.id !== body.id);
  if (duplicate) {
    return NextResponse.json(
      { error: "An administrator account with this email address already exists." },
      { status: 409 }
    );
  }

  if (!body.id) {
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long for new accounts." },
        { status: 400 }
      );
    }
    const newUser: AdminUserRecord = {
      id: `usr_${crypto.randomBytes(6).toString("hex")}`,
      name,
      email,
      password_hash: await hashPassword(password),
      role,
      permissions,
      isActive,
      createdAt: new Date().toISOString(),
      lastLogin: null,
    };
    users.push(newUser);
    await saveAdminUsers(users);
  } else {
    const target = users.find((u) => u.id === body.id);
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });
    if (target.id === auth.session.userId && !isActive) {
      return NextResponse.json(
        { error: "You cannot deactivate your own active administrator account." },
        { status: 400 }
      );
    }
    target.name = name;
    target.email = email;
    target.role = role;
    target.permissions = permissions;
    target.isActive = isActive;
    if (password) {
      if (password.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }
      target.password_hash = await hashPassword(password);
    }
    await saveAdminUsers(users);
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiPermission("users");
  if ("response" in auth) return auth.response;
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "User ID required." }, { status: 400 });
  if (id === auth.session.userId) {
    return NextResponse.json(
      { error: "You cannot delete your own logged-in administrator account." },
      { status: 400 }
    );
  }
  const users = await getAdminUsers();
  const remaining = users.filter((u) => u.id !== id);
  const hasSuper = remaining.some((u) => u.role === "SUPER_ADMIN" && u.isActive);
  if (!hasSuper) {
    return NextResponse.json(
      { error: "At least one active Super Administrator account must remain." },
      { status: 400 }
    );
  }
  await saveAdminUsers(remaining);
  return NextResponse.json({ ok: true });
}
