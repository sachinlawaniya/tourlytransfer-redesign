import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import { deleteMediaAsset, listMediaAssets, saveMediaAsset } from "@/lib/admin-data";

const ALLOWED_EXTS = new Set(["jpg", "jpeg", "png", "webp", "svg", "gif", "avif"]);

export async function GET() {
  const auth = await requireApiPermission("media");
  if ("response" in auth) return auth.response;
  const items = listMediaAssets();
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("media");
  if ("response" in auth) return auth.response;
  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please choose a valid file to upload." }, { status: 400 });
  }
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_EXTS.has(ext)) {
    return NextResponse.json(
      { error: "Unsupported format. Allowed: JPG, PNG, WEBP, SVG, AVIF." },
      { status: 400 }
    );
  }
  if (file.size > 15 * 1024 * 1024) {
    return NextResponse.json({ error: "File exceeds 15MB limit." }, { status: 400 });
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const saved = saveMediaAsset(file.name, buffer);
  return NextResponse.json({ ok: true, item: saved });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiPermission("media");
  if ("response" in auth) return auth.response;
  const name = req.nextUrl.searchParams.get("name") || "";
  if (!name) return NextResponse.json({ error: "Filename required." }, { status: 400 });
  const ok = deleteMediaAsset(name);
  if (!ok) return NextResponse.json({ error: "File not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
