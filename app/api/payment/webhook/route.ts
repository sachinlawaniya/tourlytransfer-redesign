import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  bookingSendConfirmationEmails,
  bookingStoreEvent,
  cleanText,
} from "@/lib/booking-common";

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  }

  const payload = await req.text();
  const signature = req.headers.get("stripe-signature") || "";

  const tMatch = /(?:^|,)t=(\d+)/.exec(signature);
  const vMatch = /(?:^|,)v1=([a-f0-9]+)/i.exec(signature);
  if (!tMatch || !vMatch) {
    return NextResponse.json({ error: "Invalid signature header" }, { status: 400 });
  }

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(`${tMatch[1]}.${payload}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(vMatch[1], "hex");
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return NextResponse.json({ error: "Signature verification failed" }, { status: 400 });
  }

  let event: {
    type?: string;
    data?: {
      object?: {
        id?: string;
        payment_status?: string;
        amount_total?: number;
        currency?: string;
        metadata?: Record<string, string>;
        customer_details?: { email?: string };
      };
    };
  };

  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data?.object ?? {};
    const metadata = session.metadata ?? {};

    await bookingStoreEvent({
      type: "checkout_session_completed",
      session_id: cleanText(session.id ?? "", 100),
      payment_status: cleanText(session.payment_status ?? "", 40),
      amount_total: typeof session.amount_total === "number" ? session.amount_total / 100 : null,
      currency: cleanText(session.currency ?? "", 10),
      metadata,
      source: "stripe_webhook",
    });

    if (session.payment_status === "paid" && session.id) {
      await bookingSendConfirmationEmails(
        {
          service: metadata.service || "Chauffeur Transfer",
          vehicle: metadata.vehicle || "",
          pickup: metadata.pickup || "",
          dropoff: metadata.dropoff || "",
          pickupExact: metadata.pickupExact || "",
          dropoffExact: metadata.dropoffExact || "",
          name: metadata.name || "",
          phone: metadata.phone || "",
          date: metadata.date || "",
          time: metadata.time || "",
          price: metadata.price || "",
          flight: metadata.flight || "",
          passengers: metadata.passengers || "",
          luggage: metadata.luggage || "",
          luggageNotes: metadata.luggageNotes || "",
          babySeat: metadata.babySeat || "",
          childSeatDetails: metadata.childSeatDetails || "",
          email: metadata.email || session.customer_details?.email || "",
        },
        session.id
      );
    }
  }

  return NextResponse.json({ received: true });
}
