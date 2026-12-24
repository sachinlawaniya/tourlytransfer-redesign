import { NextRequest, NextResponse } from "next/server";
import { bookingSendConfirmationEmails } from "@/lib/booking-common";

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session_id") || "";
  const stripeSecret = process.env.STRIPE_SECRET_KEY || "";

  if (!stripeSecret || !/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) {
    return NextResponse.json({ paid: false });
  }

  const res = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    {
      headers: {
        Authorization: `Basic ${Buffer.from(`${stripeSecret}:`).toString("base64")}`,
      },
    }
  );

  if (!res.ok) {
    return NextResponse.json({ paid: false });
  }

  const session = (await res.json().catch(() => ({}))) as {
    payment_status?: string;
    amount_total?: number;
    metadata?: Record<string, string>;
    customer_details?: { email?: string };
  };

  const paid = session.payment_status === "paid";

  if (paid) {
    const metadata = session.metadata ?? {};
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
      sessionId
    );
  }

  return NextResponse.json({
    paid,
    amount: typeof session.amount_total === "number" ? session.amount_total / 100 : null,
  });
}
