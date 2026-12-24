import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import {
  deleteReviewItem,
  getReviewsData,
  saveReviewItem,
  saveReviewsConfig,
  type ReviewItem,
  type ReviewsConfig,
} from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("reviews");
  if ("response" in auth) return auth.response;
  const data = await getReviewsData();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("reviews");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as {
    action?: "config" | "item";
    config?: ReviewsConfig;
    item?: ReviewItem;
  };
  if (body.action === "config" && body.config) {
    await saveReviewsConfig(body.config);
    return NextResponse.json({ ok: true });
  }
  if (body.item && body.item.author) {
    await saveReviewItem(body.item);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Invalid review payload." }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiPermission("reviews");
  if ("response" in auth) return auth.response;
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Review ID required." }, { status: 400 });
  await deleteReviewItem(id);
  return NextResponse.json({ ok: true });
}
