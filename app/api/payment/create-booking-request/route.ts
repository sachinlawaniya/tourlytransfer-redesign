import { NextRequest, NextResponse } from "next/server";
import {
  bookingSendNotification,
  bookingStoreEvent,
  cleanText,
} from "@/lib/booking-common";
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

  const pickup = cleanText(input.pickup ?? "", 200);
  const dropoff = cleanText(input.dropoff ?? "", 200);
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
  const extraMinutes = Math.max(0, Math.min(240, Number(input.extraMinutes ?? 0) || 0));
  const passengers = Math.max(1, Number(input.passengers ?? 1) || 1);
  const luggage = Math.max(0, Number(input.luggage ?? 0) || 0);
  const childSeatCount = Math.max(1, Math.min(16, Number(input.childSeatCount ?? 1) || 1));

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

  const babySeat = Boolean(input.babySeat);
  if (babySeat && childSeatCount > passengers) {
    return NextResponse.json(
      { error: "The number of child seats cannot exceed the passenger count." },
      { status: 400 }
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

  if (tab === "airport" && (!pickup || !dropoff)) {
    return NextResponse.json(
      { error: "Pickup and drop-off addresses are required." },
      { status: 400 }
    );
  }
  if (tab === "intercity" && !isSupportedDayTripRoute(pickup, route)) {
    return NextResponse.json(
      {
        requiresEnquiry: true,
        error: "This day trip needs a custom quote. Please send an enquiry instead of a priced booking request.",
      },
      { status: 422 }
    );
  }
  if (tab === "hourly" && canonicalBookingLocation(pickup) === null) {
    return NextResponse.json(
      {
        requiresEnquiry: true,
        error: "A custom pickup needs a manual quote. Please send an enquiry.",
      },
      { status: 422 }
    );
  }

  const date = cleanText(input.date ?? "", 20);
  const time = cleanText(input.time ?? "", 20);
  const contactName = cleanText(input.name ?? "", 100);
  const contactPhone = cleanText(input.phone ?? "", 50);
  const contactEmail = cleanText(input.email ?? "", 200);
  if (!pickup || !date || !time || !contactName || !contactEmail || !contactPhone) {
    return NextResponse.json({ error: "Missing booking or passenger contact details" }, { status: 400 });
  }

  // Day trips can be booked 4 hours ahead, all other rides 12 hours ahead
  const leadHours = tab === "intercity" ? 4 : 12;
  const pickupTs = Date.parse(`${date}T${time}`);
  if (!Number.isNaN(pickupTs) && pickupTs < Date.now() + leadHours * 3600 * 1000 - 300 * 1000) {
    return NextResponse.json(
      { error: `Bookings require at least ${leadHours} hours advance notice.` },
      { status: 400 }
    );
  }

  let fareQuote;
  if (tab === "airport") {
    fareQuote = await airportQuote(pickup, dropoff);
    if (!fareQuote) {
      return NextResponse.json(
        {
          requiresEnquiry: true,
          error:
            "This route could not be verified for instant pricing. Please send an enquiry for a custom quote.",
        },
        { status: 422 }
      );
    }
  } else {
    fareQuote = { pickup, dropoff };
  }

  const tripType = input.tripType === "return" || input.direction === "return" ? "return" : "oneway";
  const promoCode = cleanText(input.promoCode ?? "", 40);

  let computedPrice = "";
  try {
    const fare = bookingFareBreakdown(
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
    if (!fare) {
      return NextResponse.json(
        {
          requiresEnquiry: true,
          error: "This vehicle or route needs a custom quote. Please send an enquiry.",
        },
        { status: 422 }
      );
    }
    computedPrice = fare.totalPrice.toFixed(2);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid booking pricing" },
      { status: 400 }
    );
  }

  const event = {
    type: "booking_request",
    tab,
    service: cleanText(input.service ?? "Chauffeur Transfer", 100),
    vehicle: FLEET_RATES[vehicle].name,
    pickup,
    dropoff: dropoff || (tab === "hourly" ? `${hours} hours as directed` : route),
    pickupExact: cleanText(input.pickupExact ?? pickup, 200),
    dropoffExact: cleanText(input.dropoffExact ?? dropoff, 200),
    name: cleanText(input.name ?? "", 100),
    phone: cleanText(input.phone ?? "", 50),
    email: cleanText(input.email ?? "", 200),
    date,
    time,
    price: computedPrice,
    flight: cleanText(input.flight ?? "", 40),
    passengers,
    luggage,
    luggageNotes: cleanText(input.luggageNotes ?? "", 200),
    babySeat,
    childSeatDetails: cleanText(input.childSeatDetails ?? "", 200),
    childSeatCount: babySeat ? childSeatCount : 0,
    tripType,
    extraMinutes,
    waterPreference: cleanText(input.waterPreference ?? "", 60),
    promoCode,
    source: "booking_no_payment",
    ip: cleanText(req.headers.get("x-forwarded-for") || "", 80),
  };

  const bookingId = await bookingStoreEvent(event);
  await bookingSendNotification(event);

  return NextResponse.json({
    ok: true,
    id: bookingId,
    price: computedPrice,
  });
}