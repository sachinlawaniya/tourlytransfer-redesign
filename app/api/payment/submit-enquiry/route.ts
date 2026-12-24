import { NextRequest, NextResponse } from "next/server";
import { createEnquiryRecord } from "@/lib/booking-common";

export async function POST(req: NextRequest) {
  let input: Record<string, unknown> = {};
  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      input = (await req.json()) as Record<string, unknown>;
    } catch {
      input = {};
    }
  } else {
    try {
      const formData = await req.formData();
      formData.forEach((value, key) => {
        input[key] = typeof value === "string" ? value : value.name;
      });
    } catch {
      input = {};
    }
  }

  const result = await createEnquiryRecord(input);
  if (!result.ok) {
    return NextResponse.json({ success: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}
