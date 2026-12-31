import { currentLinks, currentSchemaLinks } from "@/lib/blog-links";

/**
 * One place that keeps prices and rules the same on every page.
 *
 * Blog articles, page titles and some JSON-LD blocks are stored in the admin panel and can still
 * hold an older price. The pairs below replace the old text with the current one when a page is shown.
 * If a text is updated in the admin panel later, its pair no longer matches and changes nothing.
 */
type Pair = [from: string, to: string];

/** Admin panel titles and descriptions. */
const SEO_TEXT: Record<string, Pair[]> = {
  "/chauffeur-service/": [
    ["€52", "€55"],
  ],
  "/hourly-chauffeur/": [
    ["2-hour minimum", "3-hour minimum"],
  ],
};

/** Text inside admin panel JSON-LD. */
const SCHEMA_TEXT: Pair[] = [
  ["Cross-border 10-hour private day trip", "Cross-border 11-hour private day trip"],
  ["10-hour excursion", "11-hour excursion"],
  ["Scenic 8-hour private day trip", "Scenic 8.5-hour private day trip"],
  ["a round trip of about 330 km", "a round trip of about 200 km"],
  ["The E-Class takes 2 large and 2 small bags, and the S-Class takes 2 large bags.", "The E-Class and S-Class take 2 large and 2 small bags."],
  ["up to 3 or 4 child safety seats", "up to 3 child safety seats"],
];

/** Blog articles, by slug. */
const BLOG_TEXT: Record<string, Pair[]> = {
  "private-chauffeur-messe-wien-austria-center-vienna": [
    ["€52", "€55"],
    ["€69", "€65"],
    ["€74", "€85"],
    ["€64.95", "€65"],
    ["€78.95", "€79"],
    ["€94.95", "€95"],
    ["<td>Up to 7</td><td>7</td>", "<td>Up to 7</td><td>6</td>"],
  ],
  "how-to-get-from-vienna-to-graz-by-car": [
    ["against €120 before", "against €120 before"],
    ["€360", "€390"],
    ["€400", "€440"],
    ["€120", "€130"],
    ["About €57", "About €63"],
    ["about €66 per person", "about €63 per person"],
    ["<td><p>Up to 7</p></td><td><p>7</p></td>", "<td><p>Up to 7</p></td><td><p>6</p></td>"],
    ["Free cancellation up to 12 hours before pickup", "Free cancellation up to 24 hours before pickup"],
  ],
  "chauffeur-hire-cost-prices-factors-booking-tips": [
    ["(€600 to €1,200 per day)", "(€600 to €1,200 per day)"],
    ["full-day bookings range from €299 to €624", "day bookings range from €223 to €660"],
    ["€52", "€55"],
    ["€69", "€65"],
    ["€74", "€85"],
    ["From €59 (promos from €55)", "From €65"],
    ["€59", "€65"],
    ["€99.59", "€95"],
    ["€156", "€165"],
    ["€207", "€195"],
    ["€222", "€255"],
    ["€208", "€220"],
    ["€276", "€260"],
    ["€296", "€340"],
    ["€416", "€440"],
    ["€552", "€520"],
    ["€592", "€680"],
    ["€520", "€550"],
    ["€624", "€660"],
    ["€299", "€223"],
    ["€334", "€416"],
    ["€144", "€140"],
    ["€360", "€390"],
    ["€432", "€546"],
    ["€594", "€642"],
    ["€540", "€570"],
    ["€522", "€549"],
    ["€160", "€177"],
    ["€480", "€577"],
    ["€600", "€610"],
    ["€216", "€231"],
    ["€648", "€742"],
    ["7 standard bags", "6 standard bags"],
    ["adds only €20", "adds only €14"],
    ["adds just €60", "adds just €40"],
    ["€106.67", "€101.67"],
    [" (with promotional city-boundary transfers from €55)", ""],
  ],
  "10-best-road-trips-from-vienna-scenic-drives-in-austria-central-europe": [
    ["€144", "€140"],
    ["€432", "€546"],
    ["7 large suitcases", "6 large suitcases"],
  ],
  "private-tour-guide-vienna": [
    ["Private city tours with TourlyTransfer start at €52 per hour in a", "By the hour, a private city tour with TourlyTransfer starts at €55 in a"],
    ["That is €208 for 4 hours and €416 for 8 hours.", "A half-day tour of 4 hours starts at €208, and 8 hours start at €440."],
    ["TourlyTransfer city tours start at €52 per hour, or €208 for four hours in an E-Class", "TourlyTransfer half-day city tours start at €208 for four hours in an E-Class, and hourly hire starts at €55"],
    ["€52", "€55"],
    ["€156", "€165"],
    ["€431", "€440"],
    ["about €144", "about €147"],
    ["€416", "€440"],
    ["€966", "€990"],
    ["about €322", "about €330"],
  ],
  "vienna-to-bratislava-christmas-markets-2026-private-chauffeur": [
    ["A direct private transfer with TourlyTransfer starts from €222.95, including", "A round trip with TourlyTransfer starts from €223 and a one-way transfer from €140, including"],
    ["€222.95", "€223"],
    ["child safety seats at no extra cost", "child safety seats for €10 each"],
  ],
  "how-does-an-airport-chauffeur-service-in-vienna-actually-work": [
    ["€144", "€140"],
    ["€360", "€390"],
    ["€432–€540", "€546–€570"],
    ["€594", "€642"],
    ["€156", "€165"],
    ["€624", "€660"],
  ],
  "airport-taxi-vs-uber-cost-comparison-which-terminal-ride-is-cheaper": [
    ["fixed rates from €55", "fixed rates from €65"],
    ["starts from €55 for a fixed price", "starts from €65 for a fixed price"],
    ["Fixed from €55", "Fixed from €65"],
    ["guaranteed fixed price from €55", "guaranteed fixed price from €65"],
    ["€52", "€55"],
    ["€144", "€140"],
    ["€432", "€546"],
    ["€594", "€642"],
    ["7 bags", "6 bags"],
    ["7 suitcases", "6 suitcases"],
  ],
  "vienna-to-budapest-by-car-or-private-driver-time-price-and-stops": [
    ["starting from €250", "starting from €546"],
    ["€250 to €320", "From €546"],
    ["€320 to €400", "From €742"],
    ["€280 to €370", "From €577"],
    ["5 to 8 large suitcases", "Up to 6 large suitcases"],
    ["2 to 3 large suitcases", "2 large suitcases"],
    ["often pays less than four separate train tickets once you add taxis to and from the stations", "pays about €144 per person, door to door"],
    ["Booking about 48 hours ahead usually gets you the best rate and guarantees the vehicle you want.", "Booking about 48 hours ahead gives you the best choice of vehicles."],
    ["though they need three or four hours&#039; notice and carry a small premium, since it depends", "though they need at least four hours&#039; notice, since it depends"],
    ["A few things sit outside that base price. An airport pickup adds a small meet and greet fee to cover parking and the wait in arrivals. A pickup between 11pm and 6am carries a night surcharge, since it&#039;s asking more of the driver.", "Airport meet and greet, parking and 60 minutes of waiting are included too, and there is no night surcharge. Only two things sit outside that price."],
    ["And a child seat, if you need one, is a small add on too, though an infant seat is usually free on request.", "And child seats are €10 each."],
    ["After that a fee applies, and a no show isn&#039;t refunded.", "Less than 24 hours before pickup, or for a no show, there is no refund."],
    ["It needs three or four hours&#039; notice and carries a small premium. Booking a day or two ahead is simpler and gets you standard pricing.", "It needs at least four hours&#039; notice. Booking a day or two ahead is simpler and gives you more vehicles to choose from."],
    ["Two to three large suitcases in the E-Class or S-Class, and five to eight in the V-Class, with no weight limits or extra fees.", "Two large suitcases in the E-Class or S-Class, and up to six in the V-Class, with no extra luggage fees."],
    ["Free up to 24 hours before pickup, with a fee after that.", "Free up to 24 hours before pickup, with no refund after that."],
  ],
  "custom-day-trip-vs-fixed-route-day-trip-from-vienna": [
    ["From €150 to €250", "From €223"],
    ["From €180 to €280", "On request"],
    ["From €220 to €350", "From €416"],
    ["From €280 to €450", "From €575"],
    ["From €260 to €400", "On request"],
    ["From €320 to €480", "From €595"],
    ["From €340 to €500", "From €595"],
    ["Approx. Cost (1 to 4 passengers)", "Price per vehicle (E-Class, up to 3 guests)"],
    ["Prices below are for a private vehicle carrying 1 to 4 passengers.", "Prices below are for a private Mercedes-Benz E-Class with up to 3 guests."],
    ["Vienna to Bratislava starts from around 150 to 250 euros for a private vehicle. Vienna to Budapest or Salzburg typically ranges from 280 to 500 euros for 1 to 4 passengers.", "A private Bratislava day trip with TourlyTransfer starts from €223 per vehicle, Budapest from €575 and Salzburg from €595."],
  ],
  "vienna-private-day-trips-companies-prices-routes": [
    ["€52", "€55"],
    ["€156", "€165"],
    ["€416", "€440"],
    ["€338 for Graz, and €120 for Bratislava.", "and €223 for Bratislava. A Graz day trip is priced on request."],
    ["€495", "€575"],
    ["€513", "€528"],
    ["€338", "On request"],
    ["€120", "€223"],
    ["7 bags", "6 bags"],
  ],
  "wachau-valley-day-trip-from-vienna-how-to-see-melk-d-rnstein-and-krems-without-rushing": [
    ["starts from updated price €450", "starts from €416"],
    ["€334", "€416"],
  ],
  "vienna-airport-guide-terminals-transport-2026": [
    ["€59", "€65"],
  ],
  "chauffeur-vs-taxi-vs-uber-in-vienna-which-to-book-2026-prices-and-rules": [
    ["€59", "€65"],
    ["€99.59", "€95"],
    ["7 bags", "6 bags"],
  ],
  "luxury-travel-in-vienna-the-complete-vip-private-travel-guide": [
    ["€334 to €563", "€416 to €595"],
    ["€52", "€55"],
    ["€416", "€440"],
    ["€334", "€416"],
    ["€563", "€595"],
  ],
  "vienna-airport-taxi-at-night-fare-pickup-guide": [
    ["€59", "€65"],
    ["€99.59", "€95"],
    ["7 standard bags", "6 standard bags"],
  ],
  "vienna-airport-transfer-with-child-seat-what-families-should-know": [
    ["€59", "€65"],
    ["€99.59", "€95"],
    ["Up to 7 bags", "Up to 6 bags"],
    ["up to 15 minutes of complimentary waiting time from the actual landing time", "up to 60 minutes of complimentary waiting time from the actual landing time"],
  ],
  "vienna-to-prague-train-bus-car-or-private-transfer": [
    ["€220", "€642"],
  ],
  "vienna-airport-to-schladming-obertauern-ski-transfer": [
    ["€480", "€567"],
    ["€490", "€574"],
    ["€560", "€607"],
    ["\"price\":\"480\"", "\"price\":\"567\""],
    ["\"price\": \"480\"", "\"price\": \"567\""],
    ["\"price\": 480", "\"price\": 567"],
    ["\"price\":\"490\"", "\"price\":\"574\""],
    ["\"price\": \"490\"", "\"price\": \"574\""],
    ["\"price\": 490", "\"price\": 574"],
    ["\"price\":\"560\"", "\"price\":\"607\""],
    ["\"price\": \"560\"", "\"price\": \"607\""],
    ["\"price\": 560", "\"price\": 607"],
    ["48 hours", "24 hours"],
  ],
  "rental-car-vs-private-transfer-in-vienna": [
    ["from around €39 each way for up to four people", "from €65 each way for up to three people"],
    ["From around €39 for up to four", "From €65 for up to three"],
  ],
  "limousine-mieten-wien-preise-cost-booking-guide": [
    ["7 bags", "6 bags"],
  ],
  "a-practical-guide-to-booking-a-private-chauffeur-in-vienna": [
    ["7 bags", "6 bags"],
  ],
  "salzburg-to-hallstatt-private-driver": [
    ["Up to 7 large suitcases", "Up to 6 large suitcases"],
  ],
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Replaces all pairs in one pass, longest first, so a new price is never replaced again. */
function applyPairs(text: string, pairs: Pair[] | undefined): string {
  if (!text || !pairs || pairs.length === 0) return text;
  const map = new Map<string, string>(pairs);
  const pattern = [...map.keys()]
    .sort((a, b) => b.length - a.length)
    .map((key) => escapeRegExp(key) + (/\d$/.test(key) ? "(?!\\d|[.,]\\d)" : ""))
    .join("|");
  return text.replace(new RegExp(pattern, "g"), (match) => map.get(match) ?? match);
}

export function currentSeoText(path: string, text: string | null | undefined): string | undefined {
  return text ? applyPairs(text, SEO_TEXT[path]) : undefined;
}

/** Old stock pictures that some JSON-LD blocks still point to. */
const OLD_SCHEMA_IMAGE =
  /https:\/\/tourlytransfer\.com\/assets\/(?:s_class|v_class|e-class|route_[a-z]+)\.(?:jpg|webp)/g;

export function currentSchema(
  path: string,
  json: string | null | undefined,
  pageImage: string | null
): string | null {
  if (!json) return null;
  let out = applyPairs(json, SCHEMA_TEXT);
  if (pageImage && path !== "/fleet/") {
    out = out.replace(OLD_SCHEMA_IMAGE, `https://tourlytransfer.com${pageImage}`);
  }
  return out;
}

/** Returns the same blog post with current prices and working links. */
export function currentBlog<T extends { slug: string }>(post: T): T {
  const slug = post.slug.replace(/^\/?blog-/, "").replace(/\.html\/?$/, "");
  const pairs = BLOG_TEXT[slug];
  return Object.fromEntries(
    Object.entries(post).map(([key, value]) => {
      if (typeof value !== "string" || /slug|image|url|date/i.test(key)) return [key, value];
      const text = applyPairs(value, pairs);
      if (key === "content") return [key, currentLinks(text)];
      return [key, key === "schema_json" ? currentSchemaLinks(text) : text];
    })
  ) as T;
}

/** First picture of a page, used for link previews on WhatsApp, Facebook, LinkedIn and X. */
export function firstImage(tree: unknown): string | null {
  const text = JSON.stringify(tree) || "";
  const hero = text.match(/--page-image[^/]{0,20}(\/assets\/[^"')\s\\]+\.(?:jpe?g|webp|png))/i);
  const any = text.match(/\/assets\/[^"')\s\\]+\.(?:jpe?g|webp|png)/i);
  return hero?.[1] ?? any?.[0] ?? null;
}