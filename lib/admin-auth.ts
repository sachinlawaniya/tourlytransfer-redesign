import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { RowDataPacket } from "mysql2/promise";
import { dbExecute, dbQuery, readJsonCache, writeJsonCache } from "./db";

export const ADMIN_COOKIE_NAME = "tt_admin_session";

export const ADMIN_PERMISSIONS = {
  dashboard: { label: "Dashboard & KPIs", desc: "Overview analytics, quick statistics, revenue KPIs", group: "General" },
  bookings: { label: "Bookings Management", desc: "View, filter, manage customer ride bookings", group: "Operations" },
  enquiries: { label: "Customer Enquiries", desc: "Customer contact & quotation inquiries", group: "Operations" },
  fleet: { label: "Fleet Management", desc: "Mercedes fleet specs, vehicle classes, media", group: "Operations" },
  services: { label: "Services & Transfers", desc: "Airport transfers, chauffeur services, events", group: "Operations" },
  pricing: { label: "Day Trips & Pricing", desc: "Day trips catalogue, rates, pricing calculator", group: "Operations" },
  blogs: { label: "Blog CMS & Editor", desc: "Article authoring, rich editor, media, SEO SERP", group: "Content" },
  cms: { label: "Website Content", desc: "Page copy, headlines, static website editor", group: "Content" },
  media: { label: "Media Library", desc: "Asset browser, uploads, photography", group: "Content" },
  reviews: { label: "Google Reviews", desc: "Customer testimonials, ratings, approvals", group: "Content" },
  translations: { label: "Translations (6)", desc: "Multilingual versions (DE, FR, IT, ES, AR, ZH)", group: "Content" },
  seo: { label: "SEO & Sitemap", desc: "Meta tags, sitemap.xml generator, crawl config", group: "Marketing" },
  users: { label: "Admin Users & Roles", desc: "Create admin accounts, assign granular permissions", group: "Security" },
  settings: { label: "Portal Settings", desc: "Master password, security, revisions & backups", group: "Security" },
} as const;

export type AdminPermission = keyof typeof ADMIN_PERMISSIONS;

export const ADMIN_ROLE_PRESETS: Record<
  string,
  { label: string; desc: string; permissions: string[] }
> = {
  SUPER_ADMIN: {
    label: "Super Administrator",
    desc: "Full unrestricted access across all portal modules",
    permissions: ["*"],
  },
  BOOKING_MANAGER: {
    label: "Booking & Dispatch Manager",
    desc: "Manage live bookings, customer ride requests, and incoming enquiries",
    permissions: ["dashboard", "bookings", "enquiries"],
  },
  CONTENT_EDITOR: {
    label: "Content & Editorial Manager",
    desc: "Author blogs, manage website content, media assets, reviews, and SEO",
    permissions: ["dashboard", "blogs", "cms", "media", "reviews", "translations", "seo"],
  },
  OPERATIONS_MANAGER: {
    label: "Fleet & Operations Manager",
    desc: "Manage vehicles, service offerings, day trip itineraries, and pricing",
    permissions: ["dashboard", "fleet", "services", "pricing"],
  },
  CUSTOM: {
    label: "Custom Role",
    desc: "Customized individual module-by-module permission set",
    permissions: [],
  },
};

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  lastLogin: string | null;
}

export interface AdminSession {
  userId: string;
  name: string;
  email: string;
  role: string;
  permissions: string[];
  exp: number;
}

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.CMS_PASSWORD ||
    "tourlytransfer-exec-secret-2026"
  );
}

export function getMasterPassword(): string {
  return process.env.CMS_PASSWORD || "Tourly@2026";
}

function signSession(payload: AdminSession): string {
  const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(b64).digest("base64url");
  return `${b64}.${sig}`;
}

function verifyToken(token: string): AdminSession | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expected = crypto.createHmac("sha256", getSessionSecret()).update(b64).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(b64, "base64url").toString("utf8")) as AdminSession;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createSessionCookieValue(session: Omit<AdminSession, "exp">): string {
  return signSession({
    ...session,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function hasAdminPermission(session: AdminSession | null, perm: string): boolean {
  if (!session) return false;
  if (session.role === "SUPER_ADMIN") return true;
  if (session.permissions.includes("*")) return true;
  return session.permissions.includes(perm);
}

export function firstPermittedAdminRoute(session: AdminSession): string {
  const permMap: Array<[string, string]> = [
    ["dashboard", "/admin/dashboard"],
    ["bookings", "/admin/bookings"],
    ["enquiries", "/admin/enquiries"],
    ["fleet", "/admin/fleet"],
    ["services", "/admin/services"],
    ["pricing", "/admin/pricing"],
    ["blogs", "/admin/blogs"],
    ["cms", "/admin/cms"],
    ["media", "/admin/media"],
    ["reviews", "/admin/reviews"],
    ["translations", "/admin/translations"],
    ["seo", "/admin/seo"],
    ["users", "/admin/users"],
    ["settings", "/admin/settings"],
  ];
  if (session.role === "SUPER_ADMIN" || session.permissions.includes("*")) {
    return "/admin/dashboard";
  }
  for (const [perm, route] of permMap) {
    if (session.permissions.includes(perm)) return route;
  }
  return "/admin/dashboard";
}

function safeEqualText(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export async function verifyPasswordHash(password: string, hash: string): Promise<boolean> {
  if (!password || !hash) return false;
  // PHP password_hash uses $2y$ prefix; normalize to $2a$ for bcryptjs compatibility
  const normalized = hash.startsWith("$2y$") ? `$2a$${hash.slice(4)}` : hash;
  try {
    return await bcrypt.compare(password, normalized);
  } catch {
    return false;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function getAdminUsers(): Promise<AdminUserRecord[]> {
  interface UserRow extends RowDataPacket {
    id: string;
    name: string;
    email: string;
    password_hash: string;
    role: string | null;
    permissions_json: string | null;
    is_active: number;
    created_at: Date | string | null;
    last_login: Date | string | null;
  }
  const rows = await dbQuery<UserRow[]>("SELECT * FROM `admin_users` ORDER BY `created_at` ASC");
  if (rows && rows.length > 0) {
    return rows.map((r) => {
      let perms: string[] = ["*"];
      try {
        const parsed = r.permissions_json ? JSON.parse(r.permissions_json) : ["*"];
        if (Array.isArray(parsed)) perms = parsed;
      } catch {
        perms = ["*"];
      }
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        password_hash: r.password_hash,
        role: r.role || "CUSTOM",
        permissions: perms,
        isActive: Boolean(r.is_active),
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        lastLogin: r.last_login ? new Date(r.last_login).toISOString() : null,
      };
    });
  }

  return readJsonCache<AdminUserRecord[]>("users.json", []);
}

export async function saveAdminUsers(users: AdminUserRecord[]): Promise<boolean> {
  const activeIds: string[] = [];
  for (const u of users) {
    activeIds.push(u.id);
    const createdSql = u.createdAt
      ? new Date(u.createdAt).toISOString().slice(0, 19).replace("T", " ")
      : new Date().toISOString().slice(0, 19).replace("T", " ");
    const lastLoginSql = u.lastLogin
      ? new Date(u.lastLogin).toISOString().slice(0, 19).replace("T", " ")
      : null;

    await dbExecute(
      `INSERT INTO \`admin_users\` (
        \`id\`, \`name\`, \`email\`, \`password_hash\`, \`role\`, \`permissions_json\`, \`is_active\`, \`last_login\`, \`created_at\`, \`updated_at\`
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        \`name\` = VALUES(\`name\`),
        \`email\` = VALUES(\`email\`),
        \`password_hash\` = VALUES(\`password_hash\`),
        \`role\` = VALUES(\`role\`),
        \`permissions_json\` = VALUES(\`permissions_json\`),
        \`is_active\` = VALUES(\`is_active\`),
        \`last_login\` = VALUES(\`last_login\`),
        \`updated_at\` = NOW()`,
      [
        u.id,
        u.name,
        u.email.toLowerCase(),
        u.password_hash,
        u.role || "CUSTOM",
        JSON.stringify(u.permissions || ["*"]),
        u.isActive ? 1 : 0,
        lastLoginSql,
        createdSql,
      ]
    );
  }

  if (activeIds.length > 0) {
    const placeholders = activeIds.map(() => "?").join(",");
    await dbExecute(`DELETE FROM \`admin_users\` WHERE \`id\` NOT IN (${placeholders})`, activeIds);
  }

  return writeJsonCache("users.json", users);
}

export async function verifyAdminLogin(
  emailInput: string,
  password: string
): Promise<{ ok: true; session: Omit<AdminSession, "exp"> } | { ok: false; error: string }> {
  const email = emailInput.trim().toLowerCase();
  const master = getMasterPassword();

  if (!email && safeEqualText(master, password)) {
    return {
      ok: true,
      session: {
        userId: "usr_master_admin",
        name: "TourlyTransfer Super Admin",
        email: "admin@tourlytransfer.com",
        role: "SUPER_ADMIN",
        permissions: ["*"],
      },
    };
  }

  const users = await getAdminUsers();
  const matched = email ? users.find((u) => u.email.toLowerCase() === email) : undefined;

  if (matched) {
    if (!matched.isActive) {
      return {
        ok: false,
        error: "This administrator account is disabled. Please contact your Super Administrator.",
      };
    }
    const pwdOk =
      (await verifyPasswordHash(password, matched.password_hash)) ||
      (matched.role === "SUPER_ADMIN" && safeEqualText(master, password));

    if (!pwdOk) {
      return {
        ok: false,
        error: "Incorrect credentials. Please verify your email and password.",
      };
    }

    matched.lastLogin = new Date().toISOString();
    await saveAdminUsers(users);

    return {
      ok: true,
      session: {
        userId: matched.id,
        name: matched.name,
        email: matched.email,
        role: matched.role || "SUPER_ADMIN",
        permissions: matched.permissions || ["*"],
      },
    };
  }

  if (email && email.includes("admin") && safeEqualText(master, password)) {
    return {
      ok: true,
      session: {
        userId: "usr_master_admin",
        name: "TourlyTransfer Super Admin",
        email,
        role: "SUPER_ADMIN",
        permissions: ["*"],
      },
    };
  }

  return {
    ok: false,
    error: "Invalid administrator credentials. Please check and try again.",
  };
}
