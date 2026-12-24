import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/admin-api";
import { deleteEnquiry, getAllEnquiries, updateEnquiry } from "@/lib/admin-data";

export async function GET() {
  const auth = await requireApiPermission("enquiries");
  if ("response" in auth) return auth.response;
  const enquiries = await getAllEnquiries();
  return NextResponse.json({ enquiries });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiPermission("enquiries");
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    notes?: string;
    quote_amount?: number;
  };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "Enquiry ID and status are required." }, { status: 400 });
  }
  await updateEnquiry(body.id, body.status, body.notes || "", body.quote_amount);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiPermission("enquiries");
  if ("response" in auth) return auth.response;
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Enquiry ID is required." }, { status: 400 });
  }
  await deleteEnquiry(id);
  return NextResponse.json({ ok: true });
}
