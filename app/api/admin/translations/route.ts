import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import {
  getTranslationsData,
  saveTranslationLang,
  TRANSLATION_LANGUAGES,
} from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("translations");
  if ("response" in auth) return auth.response;
  const dict = await getTranslationsData();
  return NextResponse.json({ languages: TRANSLATION_LANGUAGES, dict });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("translations");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as {
    lang?: string;
    entries?: Record<string, string>;
  };
  if (!body.lang || !(body.lang in TRANSLATION_LANGUAGES) || !body.entries) {
    return NextResponse.json({ error: "Valid language code and entries required." }, { status: 400 });
  }
  const dict = await saveTranslationLang(body.lang, body.entries);
  return NextResponse.json({ ok: true, dict });
}
