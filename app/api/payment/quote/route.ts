import { NextRequest, NextResponse } from "next/server";
import { cleanText } from "@/lib/booking-common";
import {
  airportQuote,
  bookingFareBreakdown,
  canonicalBookingLocation,
  CHILD_SEAT_PRICE,
  DAY_TOUR_INDEX_TO_ROUTE,
  FLEET_RATES,
  getRouteSurchargeInfo,
  isSupportedDayTripRoute,
  normalizeRouteKey,
  ROUTE_KM,
  type BookingTab,
  type FareBreakdown,
  type SurchargeInfo,
  type VehicleKey,
} from "@/lib/pricing";

export async function POST(req: NextRequest) {
  let input: Record<string, unknown> = {};
  try {
    input = (await req.json()) as Record<string, unknown>;
  } catch {
    input = {};
  }

  let rawTab = cleanText(input.tab ?? "airport", 40).toLowerCase();
  if (rawTab === "transfer") rawTab = "airport";
  if (rawTab === "tour" || rawTab === "daytrip") rawTab = "intercity";

  if (!["airport", "intercity", "hourly"].includes(rawTab)) {
    return NextResponse.json({ error: "Invalid booking type" }, { status: 400 });
  }
  const tab = rawTab as BookingTab;

  let pickup = cleanText(input.pickup ?? "", 200);
  const dropoff = cleanText(input.dropoff ?? "", 200);

  let rawRoute = cleanText(input.route ?? "", 100);
  if (/^\d+$/.test(rawRoute)) {
    const idx = Number(rawRoute);
    if (DAY_TOUR_INDEX_TO_ROUTE[idx]) rawRoute = DAY_TOUR_INDEX_TO_ROUTE[idx];
  }
  const route = normalizeRouteKey(rawRoute);
  const hours = Math.max(2, Math.min(12, Number(input.hours ?? 3) || 3));
  const tripType = input.tripType === "return" || input.direction === "return" ? "return" : "oneway";
  const extraMinutes = Math.max(0, Math.min(240, Number(input.extraMinutes ?? 0) || 0));
  const babySeat = Boolean(input.babySeat);
  const childSeatCount = Math.max(1, Math.min(16, Number(input.childSeatCount ?? 1) || 1));
  const promoCode = cleanText(input.promoCode ?? "", 40);

  let quote = null;
  let distance = 0;
  let duration = 0;

  if (tab === "airport") {
    if (!pickup || !dropoff) {
      return NextResponse.json({ error: "Missing pickup or drop-off" }, { status: 400 });
    }
    const normP = pickup.toLowerCase().replace(/[^a-z0-9]/gi, "");
    const normD = dropoff.toLowerCase().replace(/[^a-z0-9]/gi, "");
    if (normP === normD) {
      return NextResponse.json(
        { error: "Pickup and drop-off locations must be different" },
        { status: 400 }
      );
    }
    quote = await airportQuote(pickup, dropoff);
    if (!quote) {
      return NextResponse.json(
        {
          error:
            "We could not verify a driving route for these addresses. Check the addresses and try again.",
        },
        { status: 422 }
      );
    }
    distance = quote.km;
    duration = quote.minutes;
  } else if (tab === "intercity") {
    if (!isSupportedDayTripRoute(pickup, route)) {
      return NextResponse.json(
        {
          requiresEnquiry: true,
          error: "This route needs a custom quote. Please send an enquiry for manual pricing.",
        },
        { status: 422 }
      );
    }
    distance = ROUTE_KM[route] ?? 0;
  } else {
    const canon = canonicalBookingLocation(pickup);
    if (!canon) {
      return NextResponse.json(
        {
          requiresEnquiry: true,
          error: "A custom pickup needs a manual quote. Please send an enquiry.",
        },
        { status: 422 }
      );
    }
    pickup = canon;
    distance = 20 * hours;
    duration = 60 * hours;
    quote = { local: false, direction: "", km: distance, minutes: duration, pickup, dropoff, surcharge: null };
  }

  const basePrices: Record<string, number | null> = {};
  const prices: Record<string, number | null> = {};
  const breakdowns: Record<string, FareBreakdown> = {};
  let surcharge: SurchargeInfo | null = null;

  try {
    for (const vehicle of Object.keys(FLEET_RATES) as VehicleKey[]) {
      const bd = bookingFareBreakdown(
        tab,
        vehicle,
        route,
        hours,
        quote,
        babySeat,
        promoCode,
        childSeatCount,
        tripType,
        extraMinutes
      );
      if (bd) {
        basePrices[vehicle] = bd.basePrice;
        prices[vehicle] = bd.totalPrice;
        breakdowns[vehicle] = bd;
        if (!surcharge && bd.surcharge) {
          surcharge = bd.surcharge;
        }
      } else {
        basePrices[vehicle] = null;
        prices[vehicle] = null;
      }
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid quote parameters" },
      { status: 400 }
    );
  }

  if (!surcharge) {
    surcharge = getRouteSurchargeInfo(tab, route, quote);
  }

  return NextResponse.json({
    distance,
    duration,
    isLocal: quote?.local ?? false,
    basePrices,
    prices,
    breakdowns,
    surcharge,
    childSeatPrice: CHILD_SEAT_PRICE,
  });
}
