import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import pricingCatalog from "@/content/pricing-catalog.json";
import { CACHE_DIR, ensureDataDirs } from "./db";

export type VehicleKey =
  | "sedan_business"
  | "eqe"
  | "sedan_first"
  | "eqs"
  | "van_business"
  | "sprinter_vip";

export type BookingTab = "airport" | "intercity" | "hourly";
export type TripType = "oneway" | "return";

export interface FleetRate {
  name: string;
  base: number;
  perKm: number | null;
  perHour: number | null;
  maxPassengers: number;
  maxLuggage: number;
}

export const FLEET_RATES: Record<VehicleKey, FleetRate> = {
  sedan_business: {
    name: "Business Sedan (E-Class)",
    base: 0,
    perKm: 1.9,
    perHour: 55.0,
    maxPassengers: 3,
    maxLuggage: 2,
  },
  eqe: {
    name: "Electric Business Sedan (EQE)",
    base: 0,
    perKm: 1.9,
    perHour: 55.0,
    maxPassengers: 3,
    maxLuggage: 2,
  },
  sedan_first: {
    name: "First Class Sedan (S-Class)",
    base: 0,
    perKm: 2.7,
    perHour: 85.0,
    maxPassengers: 3,
    maxLuggage: 2,
  },
  eqs: {
    name: "Electric First Class VIP (EQS)",
    base: 0,
    perKm: 2.7,
    perHour: 85.0,
    maxPassengers: 3,
    maxLuggage: 2,
  },
  van_business: {
    name: "VIP Executive Van (V-Class)",
    base: 0,
    perKm: 2.03,
    perHour: 65.0,
    maxPassengers: 7,
    maxLuggage: 6,
  },
  sprinter_vip: {
    name: "VIP Group Minibus (Sprinter)",
    base: 0,
    perKm: null,
    perHour: null,
    maxPassengers: 16,
    maxLuggage: 14,
  },
};

export function mapUiVehicleKey(input: string | number | undefined | null): VehicleKey {
  const s = String(input ?? "").trim().toLowerCase();
  if (s === "0" || s === "e-class" || s === "sedan_business" || s === "mercedes-benz e-class") return "sedan_business";
  if (s === "eqe" || s === "mercedes-benz eqe") return "eqe";
  if (s === "1" || s === "s-class" || s === "sedan_first" || s === "mercedes-benz s-class") return "sedan_first";
  if (s === "2" || s === "eqs" || s === "mercedes-benz eqs") return "eqs";
  if (s === "3" || s === "v-class" || s === "van_business" || s === "mercedes-benz v-class") return "van_business";
  if (s === "sprinter" || s === "sprinter_vip" || s === "mercedes-benz sprinter") return "sprinter_vip";
  return "sedan_business";
}

export function canonicalVehicleKey(vehicle: string): VehicleKey {
  if (vehicle === "eqe") return "sedan_business";
  if (vehicle === "eqs") return "sedan_first";
  if (vehicle in FLEET_RATES) return vehicle as VehicleKey;
  return mapUiVehicleKey(vehicle);
}

const ROUTE_REVERSE_MAP: Record<string, string> = {
  innsbruck_vienna: "vienna_innsbruck",
  innsbruck_to_vienna: "vienna_innsbruck",
  budapest_vienna: "vienna_budapest",
  budapest_to_vienna: "vienna_budapest",
  prague_vienna: "vienna_prague",
  prague_to_vienna: "vienna_prague",
  bratislava_vienna: "vienna_bratislava",
  bratislava_to_vienna: "vienna_bratislava",
  munich_vienna: "vienna_munich",
  munich_to_vienna: "vienna_munich",
  graz_vienna: "vienna_graz",
  graz_to_vienna: "vienna_graz",
  mariazell_vienna: "vienna_mariazell",
  mariazell_to_vienna: "vienna_mariazell",
  mauthausen_vienna: "vienna_mauthausen",
  mauthausen_to_vienna: "vienna_mauthausen",
  sonnentherme_vienna: "vienna_sonnentherme",
  sonnentherme_to_vienna: "vienna_sonnentherme",
  salzburg_vienna: "vienna_salzburg",
  salzburg_to_vienna: "vienna_salzburg",
  hallstatt_vienna: "vienna_hallstatt",
  hallstatt_to_vienna: "vienna_hallstatt",
  linz_vienna: "vienna_linz",
  linz_to_vienna: "vienna_linz",
  zell_am_see_vienna: "vienna_zell_am_see",
  zell_am_see_to_vienna: "vienna_zell_am_see",
  kitzbuhel_vienna: "vienna_kitzbuhel",
  kitzbuhel_to_vienna: "vienna_kitzbuhel",
  semmering_vienna: "vienna_semmering",
  semmering_to_vienna: "vienna_semmering",
  wachau_vienna: "vienna_wachau",
  wachau_to_vienna: "vienna_wachau",
};

export function normalizeRouteKey(route: string): string {
  const key = route.trim().toLowerCase();
  return ROUTE_REVERSE_MAP[key] ?? key;
}

export const DAY_TOUR_INDEX_TO_ROUTE = [
  "vienna_hallstatt",
  "vienna_salzburg",
  "vienna_wachau",
  "vienna_bratislava",
  "vienna_budapest",
  "vienna_prague",
  "vienna_sightseeing",
] as const;

export const ROUTE_KM: Record<string, number> = {
  vienna_salzburg: 300,
  vienna_hallstatt: 290,
  vienna_budapest: 245,
  vienna_prague: 330,
  vienna_bratislava: 80,
  vienna_graz: 200,
  vienna_innsbruck: 480,
  vienna_munich: 435,
  vienna_mariazell: 135,
  vienna_mauthausen: 165,
  vienna_sonnentherme: 105,
  vienna_linz: 185,
  vienna_zell_am_see: 395,
  vienna_kitzbuhel: 380,
  vienna_semmering: 100,
  vienna_wachau: 90,
  vienna_sightseeing: 25,
};

export const CANONICAL_BOOKING_LOCATIONS = [
  "Vienna International Airport (VIE), Schwechat",
  "Vienna Airport (VIE)",
  "Vienna City Center (Innere Stadt / Stephansplatz)",
  "Vienna City Center",
  "Vienna",
  "Hotel Sacher Vienna, Philharmoniker Str. 4",
  "Hotel Bristol, Kärntner Ring 1, Vienna",
  "Hotel Imperial, Kärntner Ring 16, Vienna",
  "The Ritz-Carlton, Schubertring 5-7, Vienna",
  "Palais Coburg, Coburgbastei 4, Vienna",
  "Vienna Central Station (Wien Hauptbahnhof)",
  "Vienna West Station (Westbahnhof)",
  "Schönbrunn Palace, Schloßstraße 47, Vienna",
  "Parndorf Designer Outlet, Austria",
  "Baden bei Wien, Austria",
  "Bratislava, Slovakia",
  "Bratislava",
  "Budapest, Hungary",
  "Budapest",
  "Salzburg, Austria",
  "Salzburg",
  "Hallstatt, Austria",
  "Hallstatt",
  "Prague, Czech Republic",
  "Prague",
  "Graz, Austria",
  "Graz",
  "Innsbruck, Austria",
  "Innsbruck",
  "Linz, Austria",
  "Linz",
  "Kitzbühel",
  "Zell am See & Kaprun",
  "Semmering & Rax",
  "Munich, Germany",
  "Salzburg Airport (SZG)",
  "Budapest Airport (BUD)",
  "Munich Airport (MUC)",
  "Prague Airport (PRG)",
  "Prague, Czechia",
];

export interface GeoPoint {
  lat: number;
  lon: number;
  country: string;
}

export const KNOWN_LOCATIONS: Record<string, GeoPoint> = {
  "berchtesgaden, germany": { lat: 47.6302, lon: 13.0006, country: "de" },
  "mondsee, austria": { lat: 47.8565, lon: 13.3497, country: "at" },
  "schönau am königssee, germany": { lat: 47.5925, lon: 12.988, country: "de" },
  "st. wolfgang im salzkammergut, austria": { lat: 47.7386, lon: 13.4474, country: "at" },
  "bad ischl, austria": { lat: 47.7115, lon: 13.6194, country: "at" },
  "kitzbühel, austria": { lat: 47.4492, lon: 12.3919, country: "at" },
  "zell am see, austria": { lat: 47.3235, lon: 12.7969, country: "at" },
  "schladming, austria": { lat: 47.393, lon: 13.687, country: "at" },
  "obertauern, austria": { lat: 47.2497, lon: 13.5597, country: "at" },
  "saalbach, austria": { lat: 47.3914, lon: 12.6367, country: "at" },
  "bad gastein, austria": { lat: 47.1152, lon: 13.1346, country: "at" },
  "passau, germany": { lat: 48.5667, lon: 13.4319, country: "de" },
  "český krumlov, czechia": { lat: 48.8127, lon: 14.3175, country: "cz" },
  "klagenfurt, austria": { lat: 46.6247, lon: 14.3053, country: "at" },
  "bled, slovenia": { lat: 46.3683, lon: 14.1146, country: "si" },
  "ljubljana, slovenia": { lat: 46.0569, lon: 14.5058, country: "si" },
  "venice, italy": { lat: 45.4408, lon: 12.3155, country: "it" },
  "szentendre, hungary": { lat: 47.6694, lon: 19.0756, country: "hu" },
  "visegrád, hungary": { lat: 47.7859, lon: 18.9711, country: "hu" },
  "esztergom, hungary": { lat: 47.7928, lon: 18.7415, country: "hu" },
  "siófok, hungary": { lat: 46.9069, lon: 18.0559, country: "hu" },
  "tihany, hungary": { lat: 46.9139, lon: 17.8895, country: "hu" },
  "eger, hungary": { lat: 47.9025, lon: 20.3772, country: "hu" },
  "brno, czechia": { lat: 49.1951, lon: 16.6068, country: "cz" },
  "zagreb, croatia": { lat: 45.815, lon: 15.9819, country: "hr" },
  "prague airport (prg)": { lat: 50.1008, lon: 14.26, country: "cz" },
  "prague airport": { lat: 50.1008, lon: 14.26, country: "cz" },
  "karlštejn, czechia": { lat: 49.936, lon: 14.188, country: "cz" },
  "mělník, czechia": { lat: 50.3505, lon: 14.4741, country: "cz" },
  "terezín, czechia": { lat: 50.511, lon: 14.1505, country: "cz" },
  "kutná hora, czechia": { lat: 49.9484, lon: 15.2682, country: "cz" },
  "plzeň, czechia": { lat: 49.7475, lon: 13.3776, country: "cz" },
  "hřensko, czechia": { lat: 50.8759, lon: 14.2425, country: "cz" },
  "karlovy vary, czechia": { lat: 50.231, lon: 12.8715, country: "cz" },
  "mariánské lázně, czechia": { lat: 49.9646, lon: 12.7012, country: "cz" },
  "české budějovice, czechia": { lat: 48.9747, lon: 14.4746, country: "cz" },
  "dresden, germany": { lat: 51.0504, lon: 13.7373, country: "de" },
  "vilshofen an der donau, germany": { lat: 48.637, lon: 13.187, country: "de" },
  "leipzig, germany": { lat: 51.3397, lon: 12.3731, country: "de" },
  "regensburg, germany": { lat: 49.0134, lon: 12.1016, country: "de" },
  "nuremberg, germany": { lat: 49.4521, lon: 11.0767, country: "de" },
  "berlin, germany": { lat: 52.52, lon: 13.405, country: "de" },
  "salzburg airport (szg)": { lat: 47.7933, lon: 13.0043, country: "at" },
  "salzburg airport": { lat: 47.7933, lon: 13.0043, country: "at" },
  "budapest airport (bud)": { lat: 47.4337, lon: 19.2611, country: "hu" },
  "budapest airport": { lat: 47.4337, lon: 19.2611, country: "hu" },
  "munich airport (muc)": { lat: 48.3538, lon: 11.7861, country: "de" },
  "munich airport": { lat: 48.3538, lon: 11.7861, country: "de" },
  "vienna international airport (vie), schwechat": { lat: 48.1103, lon: 16.5697, country: "at" },
  "vienna airport (vie)": { lat: 48.1103, lon: 16.5697, country: "at" },
  "vienna international airport": { lat: 48.1103, lon: 16.5697, country: "at" },
  "vienna airport": { lat: 48.1103, lon: 16.5697, country: "at" },
  vie: { lat: 48.1103, lon: 16.5697, country: "at" },
  "flughafen wien": { lat: 48.1103, lon: 16.5697, country: "at" },
  "vienna city center (innere stadt / stephansplatz)": { lat: 48.2085, lon: 16.3731, country: "at" },
  "vienna city centre": { lat: 48.2082, lon: 16.3738, country: "at" },
  "vienna city center": { lat: 48.2082, lon: 16.3738, country: "at" },
  vienna: { lat: 48.2082, lon: 16.3738, country: "at" },
  wien: { lat: 48.2082, lon: 16.3738, country: "at" },
  "hotel sacher vienna, philharmoniker str. 4": { lat: 48.2038, lon: 16.3695, country: "at" },
  "hotel bristol, kärntner ring 1, vienna": { lat: 48.2029, lon: 16.3708, country: "at" },
  "hotel imperial, kärntner ring 16, vienna": { lat: 48.2017, lon: 16.3745, country: "at" },
  "the ritz-carlton, schubertring 5-7, vienna": { lat: 48.2027, lon: 16.3761, country: "at" },
  "palais coburg, coburgbastei 4, vienna": { lat: 48.2077, lon: 16.3792, country: "at" },
  "vienna central station (wien hauptbahnhof)": { lat: 48.1851, lon: 16.3764, country: "at" },
  "vienna west station (westbahnhof)": { lat: 48.1969, lon: 16.3373, country: "at" },
  "schönbrunn palace, schloßstraße 47, vienna": { lat: 48.1858, lon: 16.3128, country: "at" },
  "parndorf designer outlet, austria": { lat: 47.9839, lon: 16.8583, country: "at" },
  "baden bei wien, austria": { lat: 48.0069, lon: 16.2308, country: "at" },
  "wien mitte": { lat: 48.2065, lon: 16.3852, country: "at" },
  "wien hauptbahnhof": { lat: 48.1851, lon: 16.3764, country: "at" },
  stephansplatz: { lat: 48.2085, lon: 16.3731, country: "at" },
  "schönbrunn": { lat: 48.1858, lon: 16.3128, country: "at" },
  schoenbrunn: { lat: 48.1858, lon: 16.3128, country: "at" },
  "salzburg, austria": { lat: 47.8095, lon: 13.055, country: "at" },
  salzburg: { lat: 47.8095, lon: 13.055, country: "at" },
  "hallstatt, austria": { lat: 47.5622, lon: 13.6493, country: "at" },
  hallstatt: { lat: 47.5622, lon: 13.6493, country: "at" },
  "graz, austria": { lat: 47.0707, lon: 15.4395, country: "at" },
  graz: { lat: 47.0707, lon: 15.4395, country: "at" },
  "linz, austria": { lat: 48.3069, lon: 14.2858, country: "at" },
  linz: { lat: 48.3069, lon: 14.2858, country: "at" },
  "innsbruck, austria": { lat: 47.2692, lon: 11.4041, country: "at" },
  innsbruck: { lat: 47.2692, lon: 11.4041, country: "at" },
  "kitzbühel": { lat: 47.4492, lon: 12.3919, country: "at" },
  kitzbuhel: { lat: 47.4492, lon: 12.3919, country: "at" },
  "zell am see & kaprun": { lat: 47.3235, lon: 12.7969, country: "at" },
  "zell am see": { lat: 47.3235, lon: 12.7969, country: "at" },
  "semmering & rax": { lat: 47.6383, lon: 15.83, country: "at" },
  semmering: { lat: 47.6383, lon: 15.83, country: "at" },
  klagenfurt: { lat: 46.6247, lon: 14.3053, country: "at" },
  villach: { lat: 46.6111, lon: 13.8558, country: "at" },
  baden: { lat: 48.0069, lon: 16.2308, country: "at" },
  "wiener neustadt": { lat: 47.8132, lon: 16.2443, country: "at" },
  "st poelten": { lat: 48.2044, lon: 15.6229, country: "at" },
  "st. pölten": { lat: 48.2044, lon: 15.6229, country: "at" },
  eisenstadt: { lat: 47.8457, lon: 16.5233, country: "at" },
  parndorf: { lat: 47.9839, lon: 16.8583, country: "at" },
  mariazell: { lat: 47.7736, lon: 15.3186, country: "at" },
  mauthausen: { lat: 48.2411, lon: 14.5161, country: "at" },
  sonnentherme: { lat: 47.5003, lon: 16.5978, country: "at" },
  lutzmannsburg: { lat: 47.5003, lon: 16.5978, country: "at" },
  melk: { lat: 48.2274, lon: 15.3324, country: "at" },
  wachau: { lat: 48.3962, lon: 15.5204, country: "at" },
  duernstein: { lat: 48.3962, lon: 15.5204, country: "at" },
  "dürnstein": { lat: 48.3962, lon: 15.5204, country: "at" },
  krems: { lat: 48.4092, lon: 15.6142, country: "at" },
  budapest: { lat: 47.4979, lon: 19.0402, country: "hu" },
  "budapest, hungary": { lat: 47.4979, lon: 19.0402, country: "hu" },
  gyor: { lat: 47.6875, lon: 17.6504, country: "hu" },
  "győr": { lat: 47.6875, lon: 17.6504, country: "hu" },
  "győr, hungary": { lat: 47.6875, lon: 17.6504, country: "hu" },
  sopron: { lat: 47.6859, lon: 16.5905, country: "hu" },
  "sopron, hungary": { lat: 47.6859, lon: 16.5905, country: "hu" },
  balaton: { lat: 46.9069, lon: 18.0559, country: "hu" },
  siofok: { lat: 46.9069, lon: 18.0559, country: "hu" },
  debrecen: { lat: 47.5316, lon: 21.6273, country: "hu" },
  szeged: { lat: 46.253, lon: 20.1414, country: "hu" },
  pecs: { lat: 46.0727, lon: 18.2323, country: "hu" },
  "pécs": { lat: 46.0727, lon: 18.2323, country: "hu" },
  bratislava: { lat: 48.1486, lon: 17.1077, country: "sk" },
  "bratislava, slovakia": { lat: 48.1486, lon: 17.1077, country: "sk" },
  trnava: { lat: 48.3774, lon: 17.5872, country: "sk" },
  nitra: { lat: 48.3061, lon: 18.0764, country: "sk" },
  kosice: { lat: 48.7164, lon: 21.2611, country: "sk" },
  prague: { lat: 50.0755, lon: 14.4378, country: "cz" },
  "prague, czechia": { lat: 50.0755, lon: 14.4378, country: "cz" },
  "prague, czech republic": { lat: 50.0755, lon: 14.4378, country: "cz" },
  brno: { lat: 49.1951, lon: 16.6068, country: "cz" },
  "cesky krumlov": { lat: 48.8127, lon: 14.3175, country: "cz" },
  "český krumlov": { lat: 48.8127, lon: 14.3175, country: "cz" },
  ostrava: { lat: 49.8209, lon: 18.2625, country: "cz" },
  plzen: { lat: 49.7384, lon: 13.3736, country: "cz" },
  pilsen: { lat: 49.7384, lon: 13.3736, country: "cz" },
  "munich, germany": { lat: 48.1351, lon: 11.582, country: "de" },
  munich: { lat: 48.1351, lon: 11.582, country: "de" },
  "münchen": { lat: 48.1351, lon: 11.582, country: "de" },
  passau: { lat: 48.5667, lon: 13.4319, country: "de" },
  nuremberg: { lat: 49.4521, lon: 11.0767, country: "de" },
  "nürnberg": { lat: 49.4521, lon: 11.0767, country: "de" },
  frankfurt: { lat: 50.1109, lon: 8.6821, country: "de" },
  berlin: { lat: 52.52, lon: 13.405, country: "de" },
  ljubljana: { lat: 46.0569, lon: 14.5058, country: "si" },
  maribor: { lat: 46.5547, lon: 15.6459, country: "si" },
  bled: { lat: 46.3683, lon: 14.1146, country: "si" },
  venice: { lat: 45.4408, lon: 12.3155, country: "it" },
  venezia: { lat: 45.4408, lon: 12.3155, country: "it" },
  trieste: { lat: 45.6495, lon: 13.7768, country: "it" },
  udine: { lat: 46.0711, lon: 13.2346, country: "it" },
  bolzano: { lat: 46.4983, lon: 11.3548, country: "it" },
  bozen: { lat: 46.4983, lon: 11.3548, country: "it" },
};

const KNOWN_PAIR_FALLBACK_KM: Record<string, { km: number; minutes: number }> = {
  salzburg: { km: 300, minutes: 185 },
  hallstatt: { km: 290, minutes: 200 },
  budapest: { km: 245, minutes: 155 },
  prague: { km: 330, minutes: 215 },
  bratislava: { km: 80, minutes: 55 },
  graz: { km: 200, minutes: 135 },
  linz: { km: 185, minutes: 120 },
  innsbruck: { km: 480, minutes: 300 },
  "kitzbühel": { km: 380, minutes: 255 },
  kitzbuhel: { km: 380, minutes: 255 },
  "zell am see": { km: 395, minutes: 255 },
  semmering: { km: 100, minutes: 75 },
  munich: { km: 435, minutes: 270 },
};

export const VIE_KM = 22;

export const AIRPORT_FIXED_PRICES: Record<string, Record<string, number | null>> = {
  sedan_business: {
    city_to_airport: 60.0,
    airport_to_city: 65.0,
    city_point_to_point: 55.0,
    airport_zone_1: 65.0,
    airport_to_baden: 80.0,
    airport_to_wiener_neustadt: 95.0,
    airport_to_st_poelten_eisenstadt: 125.0,
    airport_to_parndorf: 95.0,
  },
  van_business: {
    city_to_airport: 74.0,
    airport_to_city: 79.0,
    city_point_to_point: 60.0,
    airport_zone_1: 79.0,
    airport_to_baden: 84.0,
    airport_to_wiener_neustadt: 99.0,
    airport_to_st_poelten_eisenstadt: 160.0,
    airport_to_parndorf: 99.0,
  },
  sprinter_vip: {
    city_to_airport: null,
    airport_to_city: null,
    city_point_to_point: null,
    airport_zone_1: null,
    airport_to_baden: null,
    airport_to_wiener_neustadt: null,
    airport_to_st_poelten_eisenstadt: null,
    airport_to_parndorf: null,
  },
  sedan_first: {
    city_to_airport: 90.0,
    airport_to_city: 95.0,
    city_point_to_point: 75.0,
    airport_zone_1: 95.0,
    airport_to_baden: 110.0,
    airport_to_wiener_neustadt: 125.0,
    airport_to_st_poelten_eisenstadt: 199.0,
    airport_to_parndorf: 125.0,
  },
};

export const PER_KM_RATES: Record<string, number | null> = {
  sedan_business: 1.9,
  van_business: 2.03,
  sedan_first: 2.7,
  sprinter_vip: null,
};

const CATALOG_DAY_TRIP_MAP = Object.fromEntries(
  pricingCatalog.day_trips
    .filter((d) => d.fares["E-Class"] != null)
    .map((d) => [
      d.route_key,
      {
        sedan_business: d.fares["E-Class"] as number,
        van_business: d.fares["V-Class"] as number,
        sedan_first: d.fares["S-Class"] as number,
        sprinter_vip: null,
      },
    ])
);

/** Trips from, to and around Salzburg, except the published Vienna fares. */
const SALZBURG_KM_RATES: Record<string, number> = { sedan_business: 2.5, van_business: 3, sedan_first: 4 };
/** Lowest one-way fare outside the fixed Vienna zones. */
const MINIMUM_FARES: Record<string, number> = { sedan_business: 55, van_business: 60, sedan_first: 75 };

function isSalzburgAreaTrip(pickup: string, dropoff: string): boolean {
  const text = `${pickup} ${dropoff}`;
  if (!/\b(salzburg|szg)\b/i.test(text) || /\b(budapest|bud)\b/i.test(text)) return false;
  const isVienna = (v: string) =>
    !/\b(salzburg|szg)\b/i.test(v) && (isAirportText(v) || isViennaCityText(v));
  return !isVienna(pickup) && !isVienna(dropoff);
}

/** Trips from and to Prague, except the published Vienna fare and rides to Budapest. */
function isPragueAreaTrip(pickup: string, dropoff: string): boolean {
  const isPrague = (v: string) => /\b(prague|praha|prag|prg)\b/i.test(v);
  if (!isPrague(pickup) && !isPrague(dropoff)) return false;
  if (/\b(budapest|bud)\b/i.test(`${pickup} ${dropoff}`)) return false;
  const isVienna = (v: string) => !isPrague(v) && (isAirportText(v) || isViennaCityText(v));
  return !isVienna(pickup) && !isVienna(dropoff);
}

export const DAY_TRIP_PRICES: Record<string, Record<string, number | null>> = CATALOG_DAY_TRIP_MAP;

const fleetMap = Object.fromEntries(pricingCatalog.fleet.map((f) => [f.key, f]));
const eHour = fleetMap.sedan_business?.hourly_from_eur ?? 55;
const vHour = fleetMap.van_business?.hourly_from_eur ?? 65;
const sHour = fleetMap.sedan_first?.hourly_from_eur ?? 85;

export const HOURLY_PACKAGES: Record<string, Record<number, number>> = {
  sedan_business: { 2: 2 * eHour, 3: 3 * eHour, 4: 4 * eHour, 5: 5 * eHour, 6: 6 * eHour, 8: 8 * eHour, 10: 10 * eHour, 12: 12 * eHour },
  van_business: { 2: 2 * vHour, 3: 3 * vHour, 4: 4 * vHour, 5: 5 * vHour, 6: 6 * vHour, 8: 8 * vHour, 10: 10 * vHour, 12: 12 * vHour },
  sedan_first: { 2: 2 * sHour, 3: 3 * sHour, 4: 4 * sHour, 5: 5 * sHour, 6: 6 * sHour, 8: 8 * sHour, 10: 10 * sHour, 12: 12 * sHour },
};

export const CHILD_SEAT_PRICE = pricingCatalog.child_seat_eur ?? 10.0;
export const DAY_TRIP_EXTRA_HOUR_EUR = pricingCatalog.day_trip_extra_hour_eur ?? 65.0;
export const HUNGARY_SURCHARGE = 80.0;

const PUBLISHED_INTERCITY_NEEDLES: Array<{ needle: RegExp; key: string }> = [
  { needle: /\bsalzburg\b/i, key: "vienna_salzburg" },
  { needle: /\bgraz\b/i, key: "vienna_graz" },
  { needle: /\blinz\b/i, key: "vienna_linz" },
  { needle: /\binnsbruck\b/i, key: "vienna_innsbruck" },
  { needle: /\bkitzb[uü]hel\b/i, key: "vienna_kitzbuhel" },
  { needle: /\bzell am see|\bkaprun\b/i, key: "vienna_zell_am_see" },
  { needle: /\bsemmering|\brax\b/i, key: "vienna_semmering" },
  { needle: /\bbudapest\b/i, key: "vienna_budapest" },
  { needle: /\bprague|\bprag|\bpraha\b/i, key: "vienna_prague" },
  { needle: /\bbratislava\b/i, key: "vienna_bratislava" },
];

/** Fixed fares from or to Vienna Airport. The same numbers are printed on the route pages. */
const VIENNA_AIRPORT_FARES: Record<string, { "E-Class": number; "V-Class": number; "S-Class": number }> = {
  vienna_graz: { "E-Class": 390, "V-Class": 416, "S-Class": 554 },
  vienna_linz: { "E-Class": 401, "V-Class": 428, "S-Class": 570 },
  vienna_innsbruck: { "E-Class": 954, "V-Class": 1019, "S-Class": 1355 },
  vienna_kitzbuhel: { "E-Class": 756, "V-Class": 808, "S-Class": 1075 },
  vienna_zell_am_see: { "E-Class": 762, "V-Class": 814, "S-Class": 1083 },
  vienna_semmering: { "E-Class": 196, "V-Class": 209, "S-Class": 278 },
  vienna_budapest: { "E-Class": 517, "V-Class": 547, "S-Class": 701 },
  vienna_prague: { "E-Class": 671, "V-Class": 715, "S-Class": 947 },
};

/** Fares printed in the Salzburg, Budapest and Prague price tables: E-Class, V-Class, S-Class. */
const HUB_FARES: Record<string, Record<string, [number, number, number]>> = {
  salzburg: {
    "salzburg airport (szg)": [55, 60, 75],
    "berchtesgaden, germany": [80, 93, 119],
    "berchtesgaden": [80, 93, 119],
    "mondsee, austria": [70, 84, 112],
    "mondsee": [70, 84, 112],
    "schönau am königssee, germany": [88, 102, 131],
    "schönau am königssee": [88, 102, 131],
    "st. wolfgang im salzkammergut, austria": [123, 147, 196],
    "st. wolfgang im salzkammergut": [123, 147, 196],
    "bad ischl, austria": [133, 159, 212],
    "bad ischl": [133, 159, 212],
    "hallstatt, austria": [183, 219, 292],
    "hallstatt": [183, 219, 292],
    "kitzbühel, austria": [203, 243, 324],
    "kitzbühel": [203, 243, 324],
    "zell am see, austria": [210, 252, 336],
    "zell am see": [210, 252, 336],
    "schladming, austria": [223, 267, 356],
    "schladming": [223, 267, 356],
    "obertauern, austria": [228, 273, 364],
    "obertauern": [228, 273, 364],
    "saalbach, austria": [235, 282, 376],
    "saalbach": [235, 282, 376],
    "bad gastein, austria": [255, 306, 408],
    "bad gastein": [255, 306, 408],
    "passau, germany": [325, 387, 511],
    "passau": [325, 387, 511],
    "linz, austria": [338, 405, 540],
    "linz": [338, 405, 540],
    "munich, germany": [373, 444, 587],
    "munich": [373, 444, 587],
    "munich airport (muc)": [475, 567, 751],
    "innsbruck, austria": [463, 555, 740],
    "innsbruck": [463, 555, 740],
    "český krumlov, czechia": [555, 663, 879],
    "český krumlov": [555, 663, 879],
    "klagenfurt, austria": [543, 651, 868],
    "klagenfurt": [543, 651, 868],
    "bled, slovenia": [590, 705, 935],
    "bled": [590, 705, 935],
    "ljubljana, slovenia": [708, 846, 1123],
    "ljubljana": [708, 846, 1123],
    "graz, austria": [695, 834, 1112],
    "graz": [695, 834, 1112],
    "prague, czechia": [948, 1134, 1507],
    "prague": [948, 1134, 1507],
    "bratislava, slovakia": [970, 1161, 1543],
    "bratislava": [970, 1161, 1543],
    "venice, italy": [1108, 1326, 1763],
    "venice": [1108, 1326, 1763],
  },
  budapest: {
    "budapest airport (bud)": [55, 60, 75],
    "szentendre, hungary": [55, 60, 75],
    "szentendre": [55, 60, 75],
    "visegrád, hungary": [80, 86, 114],
    "visegrád": [80, 86, 114],
    "esztergom, hungary": [92, 98, 130],
    "esztergom": [92, 98, 130],
    "siófok, hungary": [204, 218, 289],
    "siófok": [204, 218, 289],
    "győr, hungary": [230, 246, 327],
    "győr": [230, 246, 327],
    "tihany, hungary": [232, 248, 330],
    "tihany": [232, 248, 330],
    "eger, hungary": [251, 268, 357],
    "eger": [251, 268, 357],
    "bratislava, slovakia": [464, 491, 626],
    "bratislava": [464, 491, 626],
    "vienna airport (vie)": [517, 547, 701],
    "brno, czechia": [700, 742, 961],
    "brno": [700, 742, 961],
    "zagreb, croatia": [736, 781, 1012],
    "zagreb": [736, 781, 1012],
    "graz, austria": [740, 785, 1017],
    "graz": [740, 785, 1017],
    "ljubljana, slovenia": [958, 1018, 1328],
    "ljubljana": [958, 1018, 1328],
    "prague, czechia": [1080, 1148, 1501],
    "prague": [1080, 1148, 1501],
    "salzburg, austria": [1118, 1189, 1555],
    "salzburg": [1118, 1189, 1555],
  },
  prague: {
    "prague airport (prg)": [55, 60, 75],
    "karlštejn, czechia": [80, 96, 128],
    "karlštejn": [80, 96, 128],
    "mělník, czechia": [120, 144, 192],
    "mělník": [120, 144, 192],
    "terezín, czechia": [158, 189, 252],
    "terezín": [158, 189, 252],
    "kutná hora, czechia": [198, 237, 316],
    "kutná hora": [198, 237, 316],
    "plzeň, czechia": [230, 276, 368],
    "plzeň": [230, 276, 368],
    "hřensko, czechia": [318, 381, 508],
    "hřensko": [318, 381, 508],
    "karlovy vary, czechia": [320, 384, 512],
    "karlovy vary": [320, 384, 512],
    "české budějovice, czechia": [368, 441, 588],
    "české budějovice": [368, 441, 588],
    "dresden, germany": [383, 456, 603],
    "dresden": [383, 456, 603],
    "český krumlov, czechia": [430, 516, 688],
    "český krumlov": [430, 516, 688],
    "mariánské lázně, czechia": [433, 519, 692],
    "mariánské lázně": [433, 519, 692],
    "brno, czechia": [515, 618, 824],
    "brno": [515, 618, 824],
    "passau, germany": [573, 684, 907],
    "passau": [573, 684, 907],
    "vilshofen an der donau, germany": [600, 717, 951],
    "vilshofen an der donau": [600, 717, 951],
    "linz, austria": [618, 738, 979],
    "linz": [618, 738, 979],
    "leipzig, germany": [653, 780, 1035],
    "leipzig": [653, 780, 1035],
    "regensburg, germany": [678, 810, 1075],
    "regensburg": [678, 810, 1075],
    "nuremberg, germany": [760, 909, 1207],
    "nuremberg": [760, 909, 1207],
    "bratislava, slovakia": [845, 1011, 1343],
    "bratislava": [845, 1011, 1343],
    "berlin, germany": [883, 1056, 1403],
    "berlin": [883, 1056, 1403],
    "munich airport (muc)": [918, 1098, 1459],
    "hallstatt, austria": [930, 1113, 1479],
    "hallstatt": [930, 1113, 1479],
    "salzburg, austria": [948, 1134, 1507],
    "salzburg": [948, 1134, 1507],
    "munich, germany": [973, 1164, 1547],
    "munich": [973, 1164, 1547],
    "budapest, hungary": [1080, 1148, 1501],
    "budapest": [1080, 1148, 1501],
  },
  vienna: {
    "munich": [781, 833, 1103],
    "munich, germany": [781, 833, 1103],
    "český krumlov": [408, 435, 574],
    "český krumlov, czechia": [408, 435, 574],
  },
};

const HUB_NAMES: Record<string, string> = {
  "salzburg": "salzburg",
  "salzburg, austria": "salzburg",
  "budapest": "budapest",
  "budapest, hungary": "budapest",
  "prague": "prague",
  "prague, czechia": "prague",
  "prague, czech republic": "prague",
  "vienna city center": "vienna",
  "vienna": "vienna",
};

/** Places with the same printed fare from Salzburg Airport. */
const SALZBURG_AIRPORT_PLACES = /^(st\. wolfgang|hallstatt|kitzbühel|zell am see|bad gastein)/;

/** A named place from the price tables always costs the printed fare, in both directions. */
function lookupHubFare(pickup: string, dropoff: string): [number, number, number] | null {
  const pu = normalizedBookingLocation(pickup);
  const dr = normalizedBookingLocation(dropoff);
  const find = (hub: string, place: string) => {
    if (hub === "salzburg airport (szg)" && SALZBURG_AIRPORT_PLACES.test(place)) {
      return HUB_FARES.salzburg[place];
    }
    return HUB_NAMES[hub] ? HUB_FARES[HUB_NAMES[hub]]?.[place] : undefined;
  };
  return find(pu, dr) ?? find(dr, pu) ?? null;
}

export function lookupPublishedIntercityFare(
  pickup: string,
  dropoff: string,
  canonVehicle: VehicleKey
): { routeKey: string; fare: number } | null {
  const pu = pickup.trim();
  const dr = dropoff.trim();
  if (!pu || !dr) return null;
  const hubFare = canonVehicle === "sprinter_vip" ? null : lookupHubFare(pu, dr);
  if (hubFare) {
    const [business, van, first] = hubFare;
    const fare = canonVehicle === "van_business" ? van : canonVehicle === "sedan_first" ? first : business;
    return { routeKey: "hub_published", fare };
  }
  // Bratislava has one published fare for Vienna city and Vienna Airport, in both directions
  if (/\bbratislava\b/i.test(`${pu} ${dr}`)) {
    const isViennaSide = (s: string) =>
      !/\bbratislava\b/i.test(s) && (isViennaCityText(s) || /\bvie\b/i.test(s));
    const bratislava = pricingCatalog.intercity_routes.find((r) => r.route_key === "vienna_bratislava");
    if (bratislava && canonVehicle !== "sprinter_vip" && (isViennaSide(pu) || isViennaSide(dr))) {
      const fare =
        canonVehicle === "van_business"
          ? bratislava.fares["V-Class"]
          : canonVehicle === "sedan_first"
            ? bratislava.fares["S-Class"]
            : bratislava.fares["E-Class"];
      return { routeKey: "vienna_bratislava", fare };
    }
  }
  // Salzburg has one published fare for Vienna city and Vienna Airport, in both directions
  if (/\bsalzburg\b/i.test(`${pu} ${dr}`)) {
    const isViennaSide = (s: string) => !/\b(salzburg|szg)\b/i.test(s) && (isViennaCityText(s) || isAirportText(s));
    const salzburg = pricingCatalog.intercity_routes.find((r) => r.route_key === "vienna_salzburg");
    if (salzburg && canonVehicle !== "sprinter_vip" && isViennaSide(pu) !== isViennaSide(dr)) {
      const fare =
        canonVehicle === "van_business"
          ? salzburg.fares["V-Class"]
          : canonVehicle === "sedan_first"
            ? salzburg.fares["S-Class"]
            : salzburg.fares["E-Class"];
      return { routeKey: "vienna_salzburg", fare };
    }
  }
  const puVienna = isViennaCityText(pu) && !isAirportText(pu);
  const drVienna = isViennaCityText(dr) && !isAirportText(dr);
  if (isAirportText(pu) !== isAirportText(dr) && canonVehicle !== "sprinter_vip") {
    const place = isAirportText(pu) ? dr : pu;
    const isOtherAirport = /airport|flughafen|\b(bud|prg)\b/i.test(place);
    const isKaprunOnly = /\bkaprun\b/i.test(place) && !/zell am see/i.test(place);
    const entry = PUBLISHED_INTERCITY_NEEDLES.find((e) => e.needle.test(place));
    const fares = entry && VIENNA_AIRPORT_FARES[entry.key];
    if (entry && fares && !isOtherAirport && !isKaprunOnly) {
      const fare =
        canonVehicle === "van_business"
          ? fares["V-Class"]
          : canonVehicle === "sedan_first"
            ? fares["S-Class"]
            : fares["E-Class"];
      return { routeKey: entry.key, fare };
    }
  }
  if (puVienna === drVienna) return null;
  const other = puVienna ? dr : pu;
  const match = PUBLISHED_INTERCITY_NEEDLES.find((entry) => entry.needle.test(other));
  if (!match) return null;
  const routeRec = pricingCatalog.intercity_routes.find((r) => r.route_key === match.key);
  if (!routeRec) return null;
  if (canonVehicle === "sprinter_vip") return null;
  const fare =
    canonVehicle === "van_business"
      ? routeRec.fares["V-Class"]
      : canonVehicle === "sedan_first"
        ? routeRec.fares["S-Class"]
        : routeRec.fares["E-Class"];
  return typeof fare === "number" ? { routeKey: match.key, fare } : null;
}
export const INTERNATIONAL_SURCHARGE = 15.0;

export const VIE_AIRPORT_LAT = 48.1103;
export const VIE_AIRPORT_LON = 16.5697;

export interface SurchargeInfo {
  type: "hungary" | "international";
  amount: number;
  name: string;
  details: string;
  included: boolean;
}

export interface AirportQuoteResult {
  local: boolean;
  direction: string;
  km: number;
  minutes: number;
  pickup: string;
  dropoff: string;
  surcharge: SurchargeInfo | null;
  /** Both ends are in the same country, so no border fee applies. */
  domestic?: boolean;
  /** City names used to find the printed fare when the guest typed a full address. */
  farePickup?: string;
  fareDropoff?: string;
}

export interface FareBreakdown {
  vehicle: string;
  basePrice: number;
  extraTimeTotal: number;
  surcharge: SurchargeInfo | null;
  extraSurcharge: number;
  childSeatPrice: number;
  childSeatCount: number;
  childSeatTotal: number;
  promoCode: string;
  promoDiscount: number;
  totalPrice: number;
}

export function normalizedBookingLocation(location: string): string {
  return location.trim().replace(/\s+/g, " ").toLowerCase();
}

export function canonicalBookingLocation(location: string): string | null {
  const norm = normalizedBookingLocation(location);
  for (const canonical of CANONICAL_BOOKING_LOCATIONS) {
    if (normalizedBookingLocation(canonical) === norm) {
      return canonical;
    }
  }
  return null;
}

const OTHER_AIRPORT_CITY =
  /\b(salzburg|szg|budapest|bud|munich|m[uü]nchen|muc|bratislava|bts|prague|praha|prg|linz|graz|innsbruck|klagenfurt|zagreb|ljubljana|brno)\b/i;

/** True only for Vienna Airport (VIE). Other airports are priced by their real distance. */
export function isAirportText(s: string): boolean {
  if (/\bvie\b/i.test(s)) return true;
  return /airport|flughafen/i.test(s) && !OTHER_AIRPORT_CITY.test(s);
}

export function isViennaCityText(address: string): boolean {
  return /\b(1[0-2]\d{2}|vienna|wien|stephansplatz|sch[oö]nbrunn|belvedere|prater|wien\s*mitte|karlsplatz|innere\s*stadt|leopoldstadt|landstra[sß]e|wieden|margareten|mariahilf|neubau|josefstadt|alsergrund|favoriten|simmering|meidling|hietzing|penzing|rudolfsheim|ottakring|hernals|w[aä]hring|d[oö]bling|brigittenau|floridsdorf|donaustadt|liesing)\b/iu.test(
    address
  );
}

export function isSupportedDayTripRoute(pickup: string, route: string): boolean {
  const canon = canonicalBookingLocation(pickup);
  const normRoute = normalizeRouteKey(route);
  return (
    canon !== null &&
    !isAirportText(canon) &&
    isViennaCityText(canon) &&
    Object.prototype.hasOwnProperty.call(DAY_TRIP_PRICES, normRoute)
  );
}

export function detectCrossBorderSurcharge(
  pickup: string,
  dropoff: string,
  route = ""
): SurchargeInfo | null {
  const text = `${pickup} ${dropoff} ${route}`.trim().toLowerCase();

  if (
    route.includes("budapest") ||
    route.includes("hungary") ||
    /\b(budapest|hungary|ungarn|magyarorsz|gyor|győr|sopron|balaton|debrecen|szeged|pecs|pécs)\b/iu.test(text)
  ) {
    return {
      type: "hungary",
      amount: HUNGARY_SURCHARGE,
      name: "Hungary Cross-Border Surcharge",
      details: "Covers Hungarian national electronic highway toll (Matrica), border compliance & vignette",
      included: false,
    };
  }

  if (
    route.includes("prague") ||
    route.includes("bratislava") ||
    route.includes("czech") ||
    route.includes("slovakia") ||
    route.includes("germany") ||
    route.includes("munich") ||
    route.includes("switzerland") ||
    route.includes("croatia") ||
    /\b(bratislava|slovakia|slowakei|slovensko|trnava|nitra|kosice)\b/iu.test(text) ||
    /\b(prague|prag|praha|czech|tschech|cesk|česk|brno|ostrava|krumlov|plzen)\b/iu.test(text) ||
    /\b(germany|deutschland|munich|münchen|passau|nuremberg|nürnberg|frankfurt|berlin)\b/iu.test(text) ||
    /\b(switzerland|schweiz|suisse|zurich|zürich|geneva|basel)\b/iu.test(text) ||
    /\b(slovenia|slowenien|slovenija|ljubljana|maribor|bled)\b/iu.test(text) ||
    /\b(croatia|kroatien|hrvatska|zagreb|split|dubrovnik|rijeka|pula|zadar)\b/iu.test(text) ||
    /\b(italy|italien|italia|venice|venezia|trieste|udine|bolzano|bozen|milan|milano)\b/iu.test(text)
  ) {
    let country = "Central Europe";
    if (/(bratislava|slovakia|slowakei|slovensko)/i.test(text)) country = "Slovakia";
    else if (/(prague|prag|praha|czech|tschech|cesk|česk|brno|krumlov)/i.test(text)) country = "Czechia";
    else if (/(germany|deutschland|munich|münchen)/i.test(text)) country = "Germany";
    else if (/(switzerland|schweiz|zurich|zürich)/i.test(text)) country = "Switzerland";
    else if (/(slovenia|slowenien|ljubljana)/i.test(text)) country = "Slovenia";
    else if (/(croatia|kroatien|zagreb)/i.test(text)) country = "Croatia";
    else if (/(italy|italien|venice|venezia)/i.test(text)) country = "Italy";

    return {
      type: "international",
      amount: INTERNATIONAL_SURCHARGE,
      name: "Central Europe Cross-Border Fee",
      details: `Applies to ${country} border crossing (highway vignettes included)`,
      included: false,
    };
  }

  return null;
}

export function getRouteSurchargeInfo(
  tab: BookingTab,
  route: string,
  airportQuoteData: AirportQuoteResult | null = null
): SurchargeInfo | null {
  if (tab === "intercity") {
    const r = normalizeRouteKey(route);
    if (r === "vienna_budapest") {
      return {
        type: "hungary",
        amount: HUNGARY_SURCHARGE,
        name: "Hungary Cross-Border Fee",
        details: "Mandatory highway vignette, border transit permit & Hungarian road taxes",
        included: false,
      };
    }
    if (r === "vienna_prague" || r === "vienna_bratislava") {
      const country = r === "vienna_prague" ? "Czechia" : "Slovakia";
      const vignette = r === "vienna_prague" ? "Czech highway vignette" : "Slovak highway vignette";
      return {
        type: "international",
        amount: INTERNATIONAL_SURCHARGE,
        name: "Central Europe Cross-Border Fee",
        details: `Applies to ${country} border crossing (${vignette} included)`,
        included: false,
      };
    }
    return detectCrossBorderSurcharge("", "", r);
  }
  if (tab === "airport" && airportQuoteData) {
    if (airportQuoteData.domestic) return null;
    if (airportQuoteData.surcharge) return airportQuoteData.surcharge;
    return detectCrossBorderSurcharge(airportQuoteData.pickup, airportQuoteData.dropoff);
  }
  return null;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function pricingCache<T>(key: string, compute: () => Promise<T | null>): Promise<T | null> {
  ensureDataDirs();
  const hash = crypto.createHash("md5").update(key).digest("hex");
  const filePath = path.join(CACHE_DIR, `${hash}.json`);
  try {
    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      if (stat.mtimeMs > Date.now() - 7 * 86400 * 1000) {
        return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
      }
    }
  } catch {
    // ignore stale cache read error
  }
  const value = await compute();
  if (value !== null) {
    try {
      fs.writeFileSync(filePath, JSON.stringify(value), "utf8");
    } catch {
      // ignore cache write error
    }
  }
  return value;
}

async function fetchJsonWithTimeout(url: string): Promise<unknown | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "TourlyTransfer/1.0 (booking@tourlytransfer.com)",
        "Accept-Language": "en,de",
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const BOOKING_COUNTRIES = new Set(["at", "de", "hu", "cz", "sk", "it", "si", "ch", "hr"]);

/** A known place typed without its country, for example "Leipzig" for "Leipzig, Germany". */
function knownPlace(key: string): GeoPoint | null {
  if (KNOWN_LOCATIONS[key]) return KNOWN_LOCATIONS[key];
  if (!key || key.includes(",")) return null;
  const full = Object.keys(KNOWN_LOCATIONS).find((name) => name.startsWith(`${key}, `));
  return full ? KNOWN_LOCATIONS[full] : null;
}

/** Second address search. It is used when the first one does not answer. */
async function geocodePhoton(query: string): Promise<GeoPoint | null> {
  const url =
    "https://photon.komoot.io/api/?" +
    new URLSearchParams({ q: query.trim(), limit: "5", lat: "48.2082", lon: "16.3738", lang: "en" }).toString();
  const data = (await fetchJsonWithTimeout(url)) as {
    features?: Array<{ geometry?: { coordinates?: number[] }; properties?: { countrycode?: string } }>;
  } | null;
  for (const feature of data?.features ?? []) {
    const country = (feature.properties?.countrycode || "").toLowerCase();
    const [lon, lat] = feature.geometry?.coordinates ?? [];
    if (BOOKING_COUNTRIES.has(country) && Number.isFinite(lat) && Number.isFinite(lon)) {
      return { lat, lon, country };
    }
  }
  return null;
}

export async function geocodeNominatim(query: string): Promise<GeoPoint | null> {
  const key = normalizedBookingLocation(query);
  const known = knownPlace(key);
  if (known) return known;
  const found = await searchAddress(query, key);
  if (found) return found;
  // An address with a Vienna postcode is always inside the city, even when no search answers.
  if (/\b1(?:0[1-9]|1\d|2[0-3])0\b/.test(key) && /\b(?:wien|vienna)\b/.test(key)) {
    return { lat: 48.2082, lon: 16.3738, country: "at" };
  }
  return null;
}

function searchAddress(query: string, key: string): Promise<GeoPoint | null> {
  return pricingCache<GeoPoint>(`geo:${key}`, async () => {
    let q = query.trim();
    const parts = q.split(",").map((p) => p.trim());
    if (parts.length > 1 && !/\d/u.test(parts[0]) && /\d/u.test(parts[1])) {
      q = parts.slice(1).join(", ");
    }
    if (
      !/austria|österreich|vienna|wien|salzburg|budapest|prague|prag|bratislava|graz|linz|germany|deutschland|hungary|czech|italy|italien|italia|switzerland|schweiz|croatia|hrvatska|slovenia|slovenija/iu.test(
        q
      )
    ) {
      q += ", Austria";
    }
    const url =
      "https://nominatim.openstreetmap.org/search?" +
      new URLSearchParams({
        q,
        format: "json",
        limit: "1",
        countrycodes: "at,de,hu,cz,sk,it,si,ch,hr",
        addressdetails: "1",
      }).toString();

    const results = (await fetchJsonWithTimeout(url)) as Array<{
      lat?: string;
      lon?: string;
      address?: { country_code?: string };
    }> | null;
    if (results && results[0]?.lat && results[0]?.lon) {
      const country = (results[0].address?.country_code || "at").toLowerCase();
      return {
        lat: Number(results[0].lat),
        lon: Number(results[0].lon),
        country,
      };
    }
    return geocodePhoton(query);
  });
}

export async function roadRoute(
  from: GeoPoint,
  to: GeoPoint,
  pickupText = "",
  dropoffText = ""
): Promise<{ km: number; minutes: number } | null> {
  const coords = `${from.lon.toFixed(5)},${from.lat.toFixed(5)};${to.lon.toFixed(5)},${to.lat.toFixed(5)}`;
  const cached = await pricingCache<{ km: number; minutes: number }>(`route:${coords}`, async () => {
    const data = (await fetchJsonWithTimeout(
      `https://router.project-osrm.org/route/v1/driving/${coords}?overview=false`
    )) as { routes?: Array<{ distance?: number; duration?: number }> } | null;
    const r = data?.routes?.[0];
    if (!r || typeof r.distance !== "number" || typeof r.duration !== "number" || r.distance <= 0) {
      return null;
    }
    return {
      km: Math.max(1, Math.round(r.distance / 1000)),
      minutes: Math.max(1, Math.round(r.duration / 60)),
    };
  });
  if (cached) return cached;

  // Known catalog route fallback when external OSRM router is unreachable
  const puKnown = Boolean(KNOWN_LOCATIONS[normalizedBookingLocation(pickupText)]);
  const drKnown = Boolean(KNOWN_LOCATIONS[normalizedBookingLocation(dropoffText)]);
  if (puKnown && drKnown) {
    const combined = `${pickupText} ${dropoffText}`.toLowerCase();
    const viennaSide = [pickupText, dropoffText].some((v) => isAirportText(v) || isViennaCityText(v));
    if (viennaSide) for (const [needle, info] of Object.entries(KNOWN_PAIR_FALLBACK_KM)) {
      if (combined.includes(needle)) return info;
    }
    const straight = haversineKm(from.lat, from.lon, to.lat, to.lon);
    return {
      km: Math.max(5, Math.round(straight * 1.25)),
      minutes: Math.max(15, Math.round(straight * 1.15)),
    };
  }
  return null;
}

function airportFixedRoute(address: string): string | null {
  const rules: Array<[string, string]> = [
    ["baden", "airport_to_baden"],
    ["wiener neustadt", "airport_to_wiener_neustadt"],
    ["st polten", "airport_to_st_poelten_eisenstadt"],
    ["st. polten", "airport_to_st_poelten_eisenstadt"],
    ["sankt polten", "airport_to_st_poelten_eisenstadt"],
    ["eisenstadt", "airport_to_st_poelten_eisenstadt"],
    ["parndorf", "airport_to_parndorf"],
  ];
  const norm = address
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  for (const [needle, route] of rules) {
    if (norm.includes(needle)) return route;
  }
  return null;
}

function airportDistanceZoneDirection(km: number): string | null {
  if (km <= 20) return "airport_zone_1";
  if (km <= 35) return "airport_to_baden";
  if (km <= 50) return "airport_to_wiener_neustadt";
  if (km <= 65) return "airport_to_st_poelten_eisenstadt";
  return null;
}

function surchargeForCountryCode(country: string): SurchargeInfo | null {
  if (country === "hu") {
    return {
      type: "hungary",
      amount: HUNGARY_SURCHARGE,
      name: "Hungary Cross-Border Fee",
      details: "Mandatory highway vignette, border transit permit & Hungarian road taxes",
      included: false,
    };
  }
  const names: Record<string, string> = {
    cz: "Czechia",
    sk: "Slovakia",
    de: "Germany",
    si: "Slovenia",
    it: "Italy",
    ch: "Switzerland",
    hr: "Croatia",
  };
  if (country in names) {
    return {
      type: "international",
      amount: INTERNATIONAL_SURCHARGE,
      name: "Central Europe Cross-Border Fee",
      details: `Applies to ${names[country]} border crossing (highway vignettes included)`,
      included: false,
    };
  }
  return null;
}

const HUB_CITIES = [
  { name: "Vienna City Center", lat: 48.2082, lon: 16.3738, country: "at", km: 13 },
  { name: "Salzburg, Austria", lat: 47.8095, lon: 13.055, country: "at", km: 7 },
  { name: "Budapest, Hungary", lat: 47.4979, lon: 19.0402, country: "hu", km: 13 },
  { name: "Prague, Czechia", lat: 50.0755, lon: 14.4378, country: "cz", km: 11 },
];

/** The hub city around a typed address. Airports and named places keep their own fare. */
async function hubCityOf(address: string): Promise<string | null> {
  const key = normalizedBookingLocation(address);
  if (HUB_NAMES[key] || /airport|flughafen|letišt|repülőt|\b(?:vie|szg|bud|prg)\b/i.test(key)) return null;
  if (Object.values(HUB_FARES).some((fares) => fares[key])) return null;
  const point = await geocodeNominatim(address);
  if (!point) return null;
  const hub = HUB_CITIES.find(
    (city) =>
      city.country === point.country.toLowerCase() &&
      haversineKm(city.lat, city.lon, point.lat, point.lon) <= city.km
  );
  return hub?.name ?? null;
}

export async function airportQuote(pickup: string, dropoff: string): Promise<AirportQuoteResult | null> {
  const quote = await distanceQuote(pickup, dropoff);
  if (!quote || quote.local) return quote;
  const from = await hubCityOf(pickup);
  const to = await hubCityOf(dropoff);
  if ((!from && !to) || from === to) return quote;
  return { ...quote, farePickup: from ?? pickup, fareDropoff: to ?? dropoff };
}

async function distanceQuote(pickup: string, dropoff: string): Promise<AirportQuoteResult | null> {
  const airport: GeoPoint = { lat: VIE_AIRPORT_LAT, lon: VIE_AIRPORT_LON, country: "at" };
  const pickupIsAirport = isAirportText(pickup);
  const dropoffIsAirport = isAirportText(dropoff);
  let crossSurcharge = detectCrossBorderSurcharge(pickup, dropoff);

  if (pickupIsAirport !== dropoffIsAirport) {
    const direction = pickupIsAirport ? "airport_to_city" : "city_to_airport";
    const cityAddress = pickupIsAirport ? dropoff : pickup;
    const namedRoute = canonicalBookingLocation(cityAddress) !== null ? airportFixedRoute(cityAddress) : null;
    if (namedRoute !== null) {
      return {
        local: true,
        direction: namedRoute,
        km: VIE_KM,
        minutes: 30,
        pickup,
        dropoff,
        surcharge: null,
      };
    }

    const point = await geocodeNominatim(cityAddress);
    if (!point) return null;

    const country = (point.country || "at").toLowerCase();
    if (!crossSurcharge && country && country !== "at") {
      crossSurcharge = surchargeForCountryCode(country);
    }

    const cityCenter = { lat: 48.2082, lon: 16.3738 };
    if (
      country === "at" &&
      !crossSurcharge &&
      haversineKm(cityCenter.lat, cityCenter.lon, point.lat, point.lon) <= 13
    ) {
      return {
        local: true,
        direction,
        km: VIE_KM,
        minutes: 25,
        pickup,
        dropoff,
        surcharge: null,
      };
    }

    const route = pickupIsAirport
      ? await roadRoute(airport, point, pickup, dropoff)
      : await roadRoute(point, airport, pickup, dropoff);
    if (!route) return null;

    if (country === "at" && !crossSurcharge) {
      const zoneDir = airportDistanceZoneDirection(route.km);
      if (zoneDir !== null) {
        return {
          local: true,
          direction: zoneDir,
          km: route.km,
          minutes: route.minutes,
          pickup,
          dropoff,
          surcharge: null,
        };
      }
    }

    return {
      local: false,
      direction,
      pickup,
      dropoff,
      surcharge: crossSurcharge,
      km: route.km,
      minutes: route.minutes,
    };
  }

  const from = await geocodeNominatim(pickup);
  const to = await geocodeNominatim(dropoff);
  if (!from || !to) return null;

  const route = await roadRoute(from, to, pickup, dropoff);
  if (!route) return null;

  const domestic = from.country.toLowerCase() === to.country.toLowerCase();
  if (domestic) crossSurcharge = null;
  if (!crossSurcharge && !domestic) {
    const codes = [from.country.toLowerCase(), to.country.toLowerCase()].filter(Boolean);
    if (codes.includes("hu")) {
      crossSurcharge = surchargeForCountryCode("hu");
    } else {
      for (const cc of codes) {
        const sc = surchargeForCountryCode(cc);
        if (sc) {
          crossSurcharge = sc;
          break;
        }
      }
    }
  }

  const cityCenter = { lat: 48.2082, lon: 16.3738 };
  if (
    !crossSurcharge &&
    from.country.toLowerCase() === "at" &&
    to.country.toLowerCase() === "at" &&
    haversineKm(cityCenter.lat, cityCenter.lon, from.lat, from.lon) <= 13 &&
    haversineKm(cityCenter.lat, cityCenter.lon, to.lat, to.lon) <= 13 &&
    route.km <= 25
  ) {
    return {
      local: true,
      direction: "city_point_to_point",
      pickup,
      dropoff,
      surcharge: null,
      km: route.km,
      minutes: route.minutes,
    };
  }

  return {
    local: false,
    direction: "",
    domestic,
    pickup,
    dropoff,
    surcharge: crossSurcharge,
    km: route.km,
    minutes: route.minutes,
  };
}

export function bookingFareBreakdown(
  tab: BookingTab,
  vehicle: VehicleKey,
  route: string,
  hours: number,
  quoteData: Partial<AirportQuoteResult> | null,
  babySeat = false,
  promoCode = "",
  childSeatCount = 1,
  tripType: TripType = "oneway",
  extraMinutes = 0
): FareBreakdown | null {
  const canonVehicle = canonicalVehicleKey(vehicle);
  let surcharge: SurchargeInfo | null = null;
  let basePrice = 0;

  if (tab === "hourly") {
    const rate = FLEET_RATES[canonVehicle]?.perHour;
    if (!HOURLY_PACKAGES[canonVehicle] || rate === null || rate === undefined) {
      return null;
    }
    if (hours < 3 || hours > 12) {
      throw new Error("Hourly bookings must be between 3 and 12 hours.");
    }
    basePrice = hours * rate;
    surcharge = null;
  } else if (tab === "intercity") {
    const normRoute = normalizeRouteKey(route);
    if (Object.prototype.hasOwnProperty.call(DAY_TRIP_PRICES, normRoute)) {
      const dayTripFare = DAY_TRIP_PRICES[normRoute]?.[canonVehicle] ?? null;
      if (dayTripFare === null) return null;
      basePrice = dayTripFare;
      surcharge = getRouteSurchargeInfo("intercity", normRoute);
      if (surcharge) surcharge = { ...surcharge, included: true };
    } else {
      const kmRate = PER_KM_RATES[canonVehicle];
      const kmDist = ROUTE_KM[normRoute];
      if (kmRate === null || kmRate === undefined || !kmDist) return null;
      const oneWayPrice = Math.round(kmDist * kmRate * 100) / 100;
      basePrice = tripType === "return" ? Math.round(oneWayPrice * 2 * 100) / 100 : oneWayPrice;
      surcharge = detectCrossBorderSurcharge("", "", normRoute);
      if (surcharge) surcharge = { ...surcharge, included: false };
    }
  } else if (quoteData?.local) {
    const dir = quoteData.direction || "";
    const fixed = AIRPORT_FIXED_PRICES[canonVehicle]?.[dir] ?? null;
    if (fixed === null) return null;
    if (tripType === "return") {
      const returnDir =
        dir === "airport_to_city"
          ? "city_to_airport"
          : dir === "city_to_airport"
            ? "airport_to_city"
            : dir;
      const inbound = AIRPORT_FIXED_PRICES[canonVehicle]?.[returnDir] ?? fixed;
      basePrice = fixed + (inbound ?? fixed);
    } else {
      basePrice = fixed;
    }
    surcharge = getRouteSurchargeInfo("airport", "", quoteData as AirportQuoteResult);
    if (surcharge) surcharge = { ...surcharge, included: false };
  } else {
    const published = quoteData
      ? lookupPublishedIntercityFare(
          quoteData.farePickup ?? quoteData.pickup ?? "",
          quoteData.fareDropoff ?? quoteData.dropoff ?? "",
          canonVehicle
        )
      : null;
    if (published) {
      basePrice = tripType === "return" ? published.fare * 2 : published.fare;
      surcharge =
        quoteData?.surcharge ??
        detectCrossBorderSurcharge(quoteData?.pickup ?? "", quoteData?.dropoff ?? "");
      // Rides inside one country have no border fee. A return trip pays the fee once.
      if (published.routeKey === "hub_published") {
        if (quoteData?.domestic) surcharge = null;
        else if (surcharge && tripType === "return") basePrice -= surcharge.amount;
      }
      if (surcharge) surcharge = { ...surcharge, included: true };
    } else {
      const kmRate =
        quoteData && (isSalzburgAreaTrip(quoteData.pickup ?? "", quoteData.dropoff ?? "") || isPragueAreaTrip(quoteData.pickup ?? "", quoteData.dropoff ?? ""))
          ? (SALZBURG_KM_RATES[canonVehicle] ?? null)
          : PER_KM_RATES[canonVehicle];
      if (!quoteData || kmRate === null || kmRate === undefined) return null;
      const kmPrice = (quoteData.km || 0) * kmRate;
      const oneWayPrice =
        kmPrice > 0
          ? Math.max(MINIMUM_FARES[canonVehicle] ?? 0, Math.round(kmPrice * 100) / 100)
          : (AIRPORT_FIXED_PRICES[canonVehicle]?.airport_to_city ?? 65.0);
      basePrice = tripType === "return" ? Math.round(oneWayPrice * 2 * 100) / 100 : oneWayPrice;
      surcharge = quoteData.domestic
        ? null
        : (quoteData.surcharge ??
          detectCrossBorderSurcharge(quoteData.pickup ?? "", quoteData.dropoff ?? ""));
      if (surcharge) surcharge = { ...surcharge, included: false };
    }
  }

  const isDayTripBooking =
    tab === "intercity" &&
    Object.prototype.hasOwnProperty.call(DAY_TRIP_PRICES, normalizeRouteKey(route));
  const extraMins = Math.max(0, Math.min(240, extraMinutes));
  const perHour = isDayTripBooking
    ? DAY_TRIP_EXTRA_HOUR_EUR
    : (FLEET_RATES[canonVehicle]?.perHour ?? 0);
  const extraTimeTotal =
    extraMins > 0 && perHour > 0 ? Math.round((extraMins / 60) * perHour * 100) / 100 : 0;

  basePrice = Math.round(basePrice * 100) / 100;
  const extraSurcharge = surcharge && !surcharge.included ? surcharge.amount : 0;
  const normalizedSeatCount = Math.max(1, Math.min(16, childSeatCount));
  const childSeatTotal = babySeat ? Math.round(CHILD_SEAT_PRICE * normalizedSeatCount * 100) / 100 : 0;

  const vehiclePlusExtra = Math.round((basePrice + extraTimeTotal) * 100) / 100;
  const subtotal = Math.round((vehiclePlusExtra + extraSurcharge + childSeatTotal) * 100) / 100;

  let promoDiscount = 0;
  const normalizedPromo = promoCode.trim().toLowerCase();
  if (normalizedPromo !== "") {
    if (normalizedPromo !== "welcome10") {
      throw new Error("Invalid promotional code.");
    }
    promoDiscount = Math.round(vehiclePlusExtra * 0.1 * 100) / 100;
  }

  const totalPrice = Math.round(Math.max(35.0, subtotal - promoDiscount) * 100) / 100;

  return {
    vehicle,
    basePrice,
    extraTimeTotal,
    surcharge,
    extraSurcharge,
    childSeatPrice: CHILD_SEAT_PRICE,
    childSeatCount: babySeat ? normalizedSeatCount : 0,
    childSeatTotal,
    promoCode: normalizedPromo,
    promoDiscount,
    totalPrice,
  };
}