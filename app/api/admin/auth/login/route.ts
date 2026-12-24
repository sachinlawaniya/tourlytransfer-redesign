import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionCookieValue,
  firstPermittedAdminRoute,
  verifyAdminLogin,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  let body: { email?: string; password?: string } = {};
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    body = {};
  }

  const email = String(body.email || "");
  const password = String(body.password || "");
  if (!password) {
    return NextResponse.json({ error: "Password is required." }, { status: 400 });
  }

  const auth = await verifyAdminLogin(email, password);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const fullSession = { ...auth.session, exp: Date.now() + 24 * 60 * 60 * 1000 };
  const token = createSessionCookieValue(auth.session);
  const redirectTo = firstPermittedAdminRoute(fullSession);

  const isHttps =
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https";

  const res = NextResponse.json({ ok: true, user: auth.session, redirectTo });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 24 * 60 * 60,
  });
  return res;
}
