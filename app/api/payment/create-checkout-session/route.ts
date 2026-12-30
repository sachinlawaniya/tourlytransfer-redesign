import { NextRequest, NextResponse } from "next/server";
import { bookingStoreEvent, cleanText } from "@/lib/booking-common";
import {
  airportQuote,
  bookingFareBreakdown,
  canonicalBookingLocation,
  DAY_TOUR_INDEX_TO_ROUTE,
  FLEET_RATES,
  isSupportedDayTripRoute,
  mapUiVehicleKey,
  normalizeRouteKey,
  type BookingTab,
} from "@/lib/pricing";

export async function POST(req: NextRequest) {
  let input: Record<string, unknown> = {};
  try {
    input = (await req.json()) as Record<string, unknown>;
  } catch {
    input = {};
  }

  let rawTab = cleanText(input.tab ?? "", 40).toLowerCase();
  if (rawTab === "transfer") rawTab = "airport";
  if (rawTab === "tour" || rawTab === "daytrip") rawTab = "intercity";

  const rawVehicle = cleanText(input.vehicle ?? "", 60);
  const vehicle = rawVehicle in FLEET_RATES ? (rawVehicle as keyof typeof FLEET_RATES) : mapUiVehicleKey(rawVehicle);

  let rawRoute = cleanText(input.route ?? "", 100);
  if (/^\d+$/.test(rawRoute)) {
    const idx = Number(rawRoute);
    if (DAY_TOUR_INDEX_TO_ROUTE[idx]) rawRoute = DAY_TOUR_INDEX_TO_ROUTE[idx];
  }
  const route = normalizeRouteKey(rawRoute);
  const hours = Math.max(3, Math.min(12, Number(input.hours ?? 3) || 3));
  const tripType = input.tripType === "return" || input.direction === "return" ? "return" : "oneway";
  const extraMinutes = Math.max(0, Math.min(240, Number(input.extraMinutes ?? 0) || 0));

  const waterPreference = cleanText(input.waterPreference ?? "", 60);
  const pickup = cleanText(input.pickup ?? "", 200);
  const dropoff = cleanText(input.dropoff ?? "", 200);
  const pickupExact = cleanText(input.pickupExact ?? pickup, 200);
  const dropoffExact = cleanText(input.dropoffExact ?? dropoff, 200);
  const name = cleanText(input.name ?? "", 100);
  const phone = cleanText(input.phone ?? "", 50);
  const date = cleanText(input.date ?? "", 20);
  const time = cleanText(input.time ?? "", 20);
  const flight = cleanText(input.flight ?? "", 40);
  const service = cleanText(input.service ?? "Chauffeur Transfer", 100);
  const email = cleanText(input.email ?? "", 200);
  const passengers = Math.max(1, Number(input.passengers ?? 1) || 1);
  const luggage = Math.max(0, Number(input.luggage ?? 0) || 0);
  const luggageNotes = cleanText(input.luggageNotes ?? "", 200);
  const babySeat = Boolean(input.babySeat);
  const childSeatCount = Math.max(1, Math.min(16, Number(input.childSeatCount ?? 1) || 1));
  const promoCode = cleanText(input.promoCode ?? "", 40);
  const childSeatDetails = cleanText(input.childSeatDetails ?? "", 200);

  if (!(vehicle in FLEET_RATES) || !["airport", "intercity", "hourly"].includes(rawTab)) {
    return NextResponse.json({ error: "Invalid booking details" }, { status: 400 });
  }
  const tab = rawTab as BookingTab;

  if (
    passengers > FLEET_RATES[vehicle].maxPassengers ||
    luggage > FLEET_RATES[vehicle].maxLuggage
  ) {
    return NextResponse.json(
      { error: "The selected vehicle does not have enough passenger or luggage capacity." },
      { status: 400 }
    );
  }

  if (babySeat && childSeatCount > passengers) {
    return NextResponse.json(
      { error: "The number of child seats cannot exceed the passenger count." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "A valid email address is required" }, { status: 400 });
  }

  if (tab === "airport" && (!pickup || !dropoff)) {
    return NextResponse.json({ error: "Pickup and drop-off addresses are required." }, { status: 400 });
  }

  if (tab === "intercity" && !isSupportedDayTripRoute(pickup, route)) {
    return NextResponse.json(
      {
        requiresEnquiry: true,
        error: "This day trip needs a custom quote. Please send an enquiry instead of paying online.",
      },
      { status: 422 }
    );
  }

  if (tab === "hourly" && canonicalBookingLocation(pickup) === null) {
    return NextResponse.json(
      {
        requiresEnquiry: true,
        error: "A custom pickup needs a manual quote. Please send an enquiry instead of paying online.",
      },
      { status: 422 }
    );
  }

  if (tab !== "hourly" && pickup && dropoff) {
    const normP = pickup.toLowerCase().replace(/[^a-z0-9]/gi, "");
    const normD = dropoff.toLowerCase().replace(/[^a-z0-9]/gi, "");
    if (normP === normD) {
      return NextResponse.json(
        { error: "Pickup and drop-off locations cannot be identical. Please enter different locations." },
        { status: 400 }
      );
    }
  }

  if (date && time) {
    // Day trips can be booked 4 hours ahead, all other rides 12 hours ahead
    const leadHours = tab === "intercity" ? 4 : 12;
    const pickupTs = Date.parse(`${date}T${time}`);
    if (!Number.isNaN(pickupTs) && pickupTs < Date.now() + leadHours * 3600 * 1000 - 300 * 1000) {
      return NextResponse.json(
        { error: `Bookings require at least ${leadHours} hours advance notice.` },
        { status: 400 }
      );
    }
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY || "";
  if (!stripeSecret) {
    return NextResponse.json({ enabled: false });
  }

  const rates = FLEET_RATES[vehicle];
  let fareQuote;
  if (tab === "airport") {
    fareQuote = await airportQuote(pickup, dropoff);
    if (!fareQuote) {
      return NextResponse.json(
        { error: "We could not find one of these addresses. Please check them or contact us." },
        { status: 400 }
      );
    }
  } else {
    fareQuote = { pickup, dropoff };
  }

  let breakdown;
  try {
    breakdown = bookingFareBreakdown(
      tab,
      vehicle,
      route,
      hours,
      fareQuote,
      babySeat,
      promoCode,
      childSeatCount,
      tripType,
      extraMinutes
    );
    if (!breakdown) {
      return NextResponse.json(
        { error: "This vehicle requires a custom quote for this route. Please contact us." },
        { status: 422 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid fare parameters" },
      { status: 400 }
    );
  }

  const price = breakdown.totalPrice;
  const amountCents = Math.round(price * 100);
  const origin = req.nextUrl.origin;

  const successParams = new URLSearchParams();
  const sEntries: Record<string, string> = {
    service,
    vehicle: rates.name,
    pickup,
    dropoff,
    pickupExact,
    dropoffExact,
    name,
    phone,
    date,
    time,
    price: String(price),
    flight,
    passengers: String(passengers),
    luggage: String(luggage),
    luggageNotes,
    babySeat: babySeat ? "yes" : "",
    childSeatDetails,
    childSeatCount: babySeat ? String(childSeatCount) : "0",
    promoCode,
  };
  for (const [k, v] of Object.entries(sEntries)) {
    if (v) successParams.set(k, v);
  }

  const cancelParams = new URLSearchParams();
  const cEntries: Record<string, string> = {
    payment_status: "cancelled",
    tab,
    service,
    pickup,
    dropoff,
    date,
    time,
    route: tab === "intercity" ? route : "",
    hours: tab === "hourly" ? String(hours) : "",
    tripType,
    extraMinutes: extraMinutes ? String(extraMinutes) : "",
    vehicle,
    passengers: String(passengers),
    luggage: String(luggage),
    name,
    email,
    phone,
  };
  for (const [k, v] of Object.entries(cEntries)) {
    if (v) cancelParams.set(k, v);
  }

  const journey = pickup.includes("⇋") ? pickup.replace(" ⇋ ", " to ") : `${pickup} to ${dropoff}`;
  const tripDetails = `${passengers} pax · ${luggage} bags${babySeat ? " · Baby/child seat requested" : ""}`;
  const description = `${journey} · ${date} at ${time} · ${tripDetails}`;

  let invoiceDesc = description;
  if (breakdown.extraSurcharge > 0) {
    invoiceDesc += ` · ${breakdown.surcharge?.name ?? "Cross-Border Surcharge"} (+€${breakdown.extraSurcharge.toFixed(2)})`;
  }
  if (breakdown.childSeatTotal > 0) {
    invoiceDesc += ` · Child Seat (+€${breakdown.childSeatTotal.toFixed(2)})`;
  }
  if (promoCode.toLowerCase() === "welcome10") {
    invoiceDesc += " · Promo WELCOME10 (-10%)";
  }
  invoiceDesc += ` · Total: €${price.toFixed(2)}`;

  const formParams = new URLSearchParams();
  formParams.set("mode", "payment");
  formParams.set("payment_method_types[0]", "card");
  formParams.set("customer_email", email);
  formParams.set(
    "success_url",
    `${origin}/booking-success/?${successParams.toString()}&session_id={CHECKOUT_SESSION_ID}`
  );
  formParams.set("cancel_url", `${origin}/booking/?${cancelParams.toString()}`);
  formParams.set("invoice_creation[enabled]", "true");
  formParams.set("invoice_creation[invoice_data][description]", invoiceDesc);
  formParams.set(
    "invoice_creation[invoice_data][footer]",
    "TourlyTransfer · Rennbahnweg 27/21, 1220 Wien · UID: ATU79435924"
  );
  formParams.set("invoice_creation[invoice_data][metadata][tab]", tab);

  const metadata: Record<string, string> = {
    tab,
    service,
    vehicle: rates.name,
    pickup,
    dropoff,
    pickupExact,
    dropoffExact,
    name,
    phone,
    date,
    time,
    flight,
    price: String(price),
    basePrice: String(breakdown.basePrice),
    surchargeName: breakdown.surcharge?.name ?? "",
    surchargeAmount: String(breakdown.extraSurcharge),
    childSeatTotal: String(breakdown.childSeatTotal),
    promoDiscount: String(breakdown.promoDiscount),
    route,
    hours: String(hours),
    email,
    passengers: String(passengers),
    luggage: String(luggage),
    luggageNotes,
    babySeat: babySeat ? "yes" : "no",
    childSeatDetails,
    childSeatCount: babySeat ? String(childSeatCount) : "0",
    promoCode,
    tripType,
    extraMinutes: String(extraMinutes),
    waterPreference,
  };
  for (const [k, v] of Object.entries(metadata)) {
    formParams.set(`metadata[${k}]`, v);
  }

  let liIdx = 0;
  const promoNote = promoCode.toLowerCase() === "welcome10" ? " (10% promo applied)" : "";
  const baseAmountCents = Math.max(
    0,
    Math.round((breakdown.basePrice + breakdown.extraTimeTotal - breakdown.promoDiscount) * 100)
  );
  formParams.set(`line_items[${liIdx}][quantity]`, "1");
  formParams.set(`line_items[${liIdx}][price_data][currency]`, "eur");
  formParams.set(`line_items[${liIdx}][price_data][unit_amount]`, String(baseAmountCents));
  formParams.set(
    `line_items[${liIdx}][price_data][product_data][name]`,
    `${service} - ${rates.name}${promoNote}`
  );
  formParams.set(`line_items[${liIdx}][price_data][product_data][description]`, description);
  let allocatedCents = baseAmountCents;
  liIdx++;

  if (breakdown.extraSurcharge > 0) {
    const surchargeCents = Math.round(breakdown.extraSurcharge * 100);
    formParams.set(`line_items[${liIdx}][quantity]`, "1");
    formParams.set(`line_items[${liIdx}][price_data][currency]`, "eur");
    formParams.set(`line_items[${liIdx}][price_data][unit_amount]`, String(surchargeCents));
    formParams.set(
      `line_items[${liIdx}][price_data][product_data][name]`,
      breakdown.surcharge?.name ?? "Cross-Border Surcharge"
    );
    formParams.set(
      `line_items[${liIdx}][price_data][product_data][description]`,
      breakdown.surcharge?.details ?? "Highway toll, vignette & commercial border compliance"
    );
    allocatedCents += surchargeCents;
    liIdx++;
  }

  if (breakdown.childSeatTotal > 0) {
    const childCents = Math.round(breakdown.childSeatTotal * 100);
    formParams.set(`line_items[${liIdx}][quantity]`, "1");
    formParams.set(`line_items[${liIdx}][price_data][currency]`, "eur");
    formParams.set(`line_items[${liIdx}][price_data][unit_amount]`, String(childCents));
    formParams.set(
      `line_items[${liIdx}][price_data][product_data][name]`,
      `Child Safety Seat (${breakdown.childSeatCount}x)`
    );
    formParams.set(
      `line_items[${liIdx}][price_data][product_data][description]`,
      "ECE R44/04 certified safety seat"
    );
    allocatedCents += childCents;
    liIdx++;
  }

  if (allocatedCents !== amountCents) {
    const adjusted = Math.max(0, baseAmountCents + (amountCents - allocatedCents));
    formParams.set("line_items[0][price_data][unit_amount]", String(adjusted));
  }

  const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${stripeSecret}:`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formParams.toString(),
  });

  const session = (await stripeRes.json().catch(() => ({}))) as {
    id?: string;
    url?: string;
    error?: { message?: string };
  };

  if (!stripeRes.ok || !session.url) {
    return NextResponse.json(
      {
        error:
          session.error?.message ||
          "Could not start the payment, please try again or call us.",
      },
      { status: 502 }
    );
  }

  await bookingStoreEvent({
    type: "checkout_session_created",
    session_id: cleanText(session.id ?? "", 100),
    tab,
    service,
    vehicle: rates.name,
    pickup,
    dropoff,
    pickupExact,
    dropoffExact,
    name,
    phone,
    date,
    time,
    price,
    flight,
    passengers,
    luggage,
    luggageNotes,
    babySeat,
    childSeatDetails,
    childSeatCount: babySeat ? childSeatCount : 0,
    promoCode,
    email,
    source: "checkout_redirect",
  });

  return NextResponse.json({ url: session.url });
}