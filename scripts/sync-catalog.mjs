import fs from "node:fs";

const catalog = JSON.parse(fs.readFileSync("content/pricing-catalog.json", "utf8"));
const frags = JSON.parse(fs.readFileSync("content/fragments.json", "utf8"));
const pages = JSON.parse(fs.readFileSync("content/pages.json", "utf8"));
const reviews = JSON.parse(fs.readFileSync("data/reviews.json", "utf8"));

const euro = (n) =>
  n == null
    ? "On request"
    : "€" +
      Number(n).toLocaleString("en-IE", {
        minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2,
        maximumFractionDigits: 2,
      });

// 1. Update data/reviews.json (D5: 5.0 / 100+, D7: disable seeded rev-1..5)
reviews.config = {
  ...(reviews.config || {}),
  google_rating: 5.0,
  total_reviews: 100,
};
const SEEDED = new Set(["rev-1", "rev-2", "rev-3", "rev-4", "rev-5"]);
reviews.items = (reviews.items || []).map((item) =>
  SEEDED.has(item.id) ? { ...item, status: "DRAFT" } : item
);
fs.writeFileSync("data/reviews.json", JSON.stringify(reviews, null, 2) + "\n", "utf8");

// 2. Regenerate public/scripts/data.js from content/pricing-catalog.json
const tourData = {
  fleet: catalog.fleet.map((f) => ({
    vehicle: f.vehicle,
    class: f.class,
    booking_vehicle_id: f.key,
    homepage_booking_url: f.homepage_booking_url,
    passengers_max: f.passengers_max,
    bags_standard: f.bags_standard,
    airport_from_eur_fleet_page: f.airport_from_eur,
    hourly_from_eur_fleet_page: f.hourly_from_eur,
    features: f.features,
  })),
  route_prices: catalog.intercity_routes.map((r) => ({
    route: r.route,
    url: r.url,
    approx_distance_km: r.approx_distance_km,
    detail_page_duration: r.duration,
    fare_eur_detail_page: r.fares,
    home_card_from_eur: r.home_card_from_eur,
    home_card_duration: r.home_card_from_eur != null ? r.duration : null,
  })),
  day_tours: catalog.day_trips.map((d) => ({
    name: d.name,
    url: d.url,
    distance_km_each_way: d.distance_km_each_way,
    duration_hours: d.duration_hours,
    displayed_roundtrip_from_eur: d.fares,
    itinerary_summary: d.itinerary_summary,
    notes: d.notes,
  })),
  language_selector: [
    { code: "en", label: "English", url: "https://tourlytransfer.com/", direction: "ltr" },
    { code: "de", label: "Deutsch", url: "https://tourlytransfer.com/de/", direction: "ltr" },
    { code: "fr", label: "Français", url: "https://tourlytransfer.com/fr/", direction: "ltr" },
    { code: "es", label: "Español", url: "https://tourlytransfer.com/es/", direction: "ltr" },
    { code: "it", label: "Italiano", url: "https://tourlytransfer.com/it/", direction: "ltr" },
    { code: "zh", label: "中文", url: "https://tourlytransfer.com/zh/", direction: "ltr" },
    { code: "ar", label: "العربية", url: "https://tourlytransfer.com/ar/", direction: "rtl" },
  ],
};
fs.writeFileSync("public/scripts/data.js", "window.TOUR_DATA=" + JSON.stringify(tourData) + ";\n", "utf8");

// Helpers for AST traversal
function findAll(node, pred, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    node.forEach((c) => findAll(c, pred, out));
    return out;
  }
  if (pred(node)) out.push(node);
  if (node.children) findAll(node.children, pred, out);
  return out;
}

function replaceTextInNode(node, fn) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      if (typeof node[i] === "string") node[i] = fn(node[i]);
      else replaceTextInNode(node[i], fn);
    }
    return;
  }
  if (node.children) replaceTextInNode(node.children, fn);
}

// 3. Sync Home (b61258c2e33affe90f2f)
{
  const home = frags["b61258c2e33affe90f2f"];
  // Sync #routeList cards with catalog
  const routeList = findAll(home, (n) => n.attrs?.id === "routeList")[0];
  if (routeList) {
    const transferRecords = tourData.route_prices.filter((r) => r.home_card_from_eur != null);
    routeList.children = transferRecords.map((r) => {
      const idx = tourData.route_prices.indexOf(r);
      const href = r.url.replace("https://tourlytransfer.com", "") + "/";
      return {
        tag: "div",
        attrs: { class: "route-row" },
        children: [
          {
            tag: "div",
            attrs: {},
            children: [
              { tag: "h3", attrs: {}, children: [{ tag: "a", attrs: { href }, children: [r.route] }] },
              {
                tag: "small",
                attrs: {},
                children: [`${r.home_card_duration} · ${r.route.includes("Hallstatt") ? "Day trip" : "Private transfer"}`],
              },
            ],
          },
          {
            tag: "div",
            attrs: { class: "route-price" },
            children: [{ tag: "small", attrs: {}, children: ["From"] }, euro(r.home_card_from_eur)],
          },
          { tag: "button", attrs: { type: "button", "data-route": String(idx) }, children: ["Book"] },
        ],
      };
    });
  }

  // Sync D5 rating on Home (.hero-review & .trust)
  replaceTextInNode(home, (s) =>
    s
      .replace(/\b4\.9(\s*★)?/g, "5.0$1")
      .replace(/90\+\s*Google reviews/g, "100+ Google reviews")
  );
}

// 4. Sync <select id="tour"> across ALL fragments (Home + Booking + all 18 route/day-trip widgets)
const dayTourOptions = catalog.day_trips.slice(0, 7).map((d, i) => ({
  tag: "option",
  attrs: { value: String(i) },
  children: [d.name],
}));
for (const root of Object.values(frags)) {
  for (const sel of findAll(root, (n) => n.tag === "select" && n.attrs?.id === "tour")) {
    sel.children = dayTourOptions;
  }
}

// 5. Sync /booking/ table (c930316206c7909caca6)
{
  const bk = frags["c930316206c7909caca6"];
  const tbody = findAll(bk, (n) => n.tag === "tbody")[0];
  if (tbody) {
    const rows = [
      ["Hourly chauffeur E-Class per hour", "€55"],
      ["Hourly chauffeur S-Class per hour", "€85"],
      ["Vienna City point-to-point", "€55"],
      ["City Center → VIE Airport", "€60"],
      ["VIE Airport → City Center", "€65"],
      ["Vienna → Bratislava transfer", "€167"],
      ["Vienna → Semmering & Rax ski transfer", "€240"],
      ["Vienna → Graz transfer", "€390"],
      ["Vienna → Linz transfer", "€390"],
      ["Vienna → Budapest transfer", "€546"],
      ["Vienna → Salzburg transfer", "€570"],
      ["Vienna → Prague transfer", "€642"],
      ["Vienna → Kitzbühel transfer", "€670"],
      ["Vienna → Zell am See & Kaprun transfer", "€720"],
      ["Vienna → Innsbruck transfer", "€912"],
      ["Vienna Sightseeing Tour", "€208"],
      ["Bratislava Day Trip", "€223"],
      ["Wachau Valley Day Trip", "€416"],
      ["Budapest Day Trip", "€575"],
      ["Hallstatt Day Trip", "€595"],
      ["Salzburg Day Trip", "€595"],
      ["Prague Day Trip", "€528"],
    ];
    tbody.children = rows.map(([svc, price]) => ({
      tag: "tr",
      attrs: {},
      children: [
        { tag: "td", attrs: {}, children: [svc] },
        { tag: "td", attrs: {}, children: [price] },
      ],
    }));
  }
}

// 6. Sync /austria-private-transfers/ (00b621d63cb3145dea9b): route card prices + 48h FAQ
{
  const ap = frags["00b621d63cb3145dea9b"];
  for (const card of findAll(
    ap,
    (n) => n.tag === "article" && /(?:route-card|detail-vehicle)/.test(n.attrs?.class || "")
  )) {
    const txt = JSON.stringify(card);
    if (txt.includes("Vienna to Innsbruck")) {
      replaceTextInNode(card, (s) => s.replace(/From €600/g, "From €912"));
    } else if (txt.includes("Vienna to Semmering")) {
      replaceTextInNode(card, (s) => s.replace(/From €200/g, "From €240"));
    } else if (txt.includes("Vienna to Kitzbühel")) {
      replaceTextInNode(card, (s) => s.replace(/From €600/g, "From €670"));
    } else if (txt.includes("Vienna to Zell am See")) {
      replaceTextInNode(card, (s) => s.replace(/From €600/g, "From €720"));
    }
  }
  replaceTextInNode(ap, (s) =>
    s.replace(
      "Point-to-point transfers allow free cancellation at least 12 hours before pickup; later cancellations incur the full fare.",
      "Transfers and day trips allow free cancellation 24 hours or more before pickup for a full refund; cancellations less than 24 hours before pickup or no-shows are non-refundable."
    )
  );
}

// 7. Sync /services/ (d611c558114155fd56ff): route cards matching documents
{
  const sv = frags["d611c558114155fd56ff"];
  replaceTextInNode(sv, (s) =>
    s
      .replace(/€380/g, "€390")
      .replace(/€351\.50/g, "€390")
      .replace(/€190/g, "€240")
      .replace(/€722/g, "€670")
      .replace(/€750\.50/g, "€720")
  );
}

// 8. Sync /corporate-chauffeur/ (425bdaf8a3019ac224f9): Salzburg €595 -> €570
{
  const cc = frags["425bdaf8a3019ac224f9"];
  replaceTextInNode(cc, (s) => s.replace(/E-Class €595/g, "E-Class €570"));
}

// 9. Sync /vienna-prague-transfer/ & /vienna-bratislava-transfer/ whole-Euro format (1.4)
{
  replaceTextInNode(frags["6275fc96499959d262d2"], (s) =>
    s.replace(/€684\.90/g, "€685").replace(/€545\.50/g, "€546")
  );
  replaceTextInNode(frags["c0ba2a51672a60881e69"], (s) =>
    s.replace(/€177\.40/g, "€177").replace(/€545\.50/g, "€546")
  );
}

// 10. Sync /hourly-chauffeur/ (2613e22ece6cabaacd21) S-Class €90 -> €85 (D3, 1.2)
{
  replaceTextInNode(frags["2613e22ece6cabaacd21"], (s) =>
    s
      .replace(/Hourly rate: €90/g, "Hourly rate: €85")
      .replace(/€90 · Two-hour/g, "€85 · Two-hour")
  );
}

// 11. Sync /cancellation-policy/ (b4b254a8141f73a791b8) Section 1 timeframe labels (D4: 24h, 2.1)
{
  const cp = frags["b4b254a8141f73a791b8"];
  const policyBlock = findAll(cp, (n) => n.attrs?.class === "policy-block")[0];
  if (policyBlock?.children?.[0]) {
    const art0 = policyBlock.children[0];
    art0.children = [
      { tag: "h3", attrs: {}, children: ["1. Cancellation Timeframes & Fees"] },
      { tag: "p", attrs: {}, children: ["Our cancellation policy is structured around how far in advance you cancel before your scheduled pickup:"] },
      { tag: "h4", attrs: { style: "margin:14px 0 4px;font-size:17px;" }, children: ["24 hours or more before pickup"] },
      { tag: "p", attrs: {}, children: ["You may cancel without penalty. A 100% full refund is automatically credited back to your original payment card."] },
      { tag: "h4", attrs: { style: "margin:14px 0 4px;font-size:17px;" }, children: ["Less than 24 hours before pickup or no-show"] },
      { tag: "p", attrs: {}, children: ["Non-refundable (full booking fare applies). At this stage, your dedicated vehicle and licensed driver are confirmed, pre-dispatched, and reserved exclusively for you."] },
    ];
  }
}

// 12. Fix Child seats D2 (€10 each) on /faq/, /event-transportation/, /fleet/ and normalize cancellation to 24h globally
{
  replaceTextInNode(frags["f9465e5a0aff84eb26d5"], (s) =>
    s.replace(
      "Yes, provided completely free of charge.",
      "Child safety seats (infant capsules, toddler seats, and booster seats) are available on request for €10 per seat."
    )
  );
  replaceTextInNode(frags["d8af53d6f01c711561f0"], (s) =>
    s.replace(
      "Yes, certified EU-compliant child seats (infant capsules, toddler seats, and booster cushions) are available upon request free of charge. Please simply specify the age or weight of your child during booking.",
      "Yes, certified EU-compliant child seats (infant capsules, toddler seats, and booster cushions) are available upon request for €10 per seat. Please specify the age or weight of your child during booking."
    )
  );
  const evt = frags["317e7e75f7ee8a15d627"];
  replaceTextInNode(evt, (s) =>
    s.replace(
      "Child seats are free; give us each child’s age and weight.",
      "Child seats are €10 per seat; give us each child’s age and weight."
    )
  );
  // Also remove old duplicate static review section on /event-transportation/ (contains seeded names)
  evt.children = evt.children.filter((c) => !(c?.tag === "section" && c?.attrs?.id === "reviews"));

  // Remove the 24-48h 50% refund row from /airport-transfer/ cancellation table
  const apt = frags["bdc1e259e994b16cd842"];
  for (const tbody of findAll(apt, (n) => n.tag === "tbody")) {
    tbody.children = (tbody.children || []).filter(
      (tr) => !JSON.stringify(tr).includes("24 to under 48 hours")
    );
  }

  // Normalize all 48h cancellation terms across fragments to 24 hours
  for (const root of Object.values(frags)) {
    if (!root || typeof root !== "object") continue;
    // Remove standalone 50%-fee <li> items on /chauffeur-service/ etc.
    for (const ul of findAll(root, (n) => n.tag === "ul" || n.tag === "ol")) {
      ul.children = (ul.children || []).filter(
        (li) => !/24 to under 48 hours before pickup/i.test(JSON.stringify(li))
      );
    }
    replaceTextInNode(root, (s) =>
      s
        .replace(
          /Full refund (?:48|24) hours or more before pickup, 50% at 24–48 hours, and no refund below 24 hours\./g,
          "Free cancellation with a full refund 24 hours or more before pickup; cancellations less than 24 hours before pickup or no-shows are non-refundable."
        )
        .replace(
          /Cancellations made (?:48|24) hours or more before pickup qualify for a full refund\.?\s*Cancellations made 24 to under 48 hours before pickup qualify for a 50% refund\.?/g,
          "Cancellations made 24 hours or more before pickup qualify for a full refund."
        )
        .replace(
          /(?:48|24) hours or more before pickup: 100% refund\.\s*24 to under 48 hours before pickup: 50% refund\./g,
          "24 hours or more before pickup: 100% refund."
        )
        .replace(/From 48 to 24 hours before, 50% of the total is charged\.\s*/g, "")
        .replace(/From 48 to 24 hours before, you get 50% back\.\s*/g, "")
        .replace(
          /Cancellations between 24 and 48 hours receive a 50% refund\.\s*/g,
          ""
        )
        .replace(/48h\+ before pickup: 100% Full Refund · 24h–48h: 50% Refund · Under 24h: Non-refundable/g, "24h+ before pickup: 100% Full Refund · Under 24h: Non-refundable")
        .replace(/Cancel free up to (?:48|24) hours before pickup, or with a 50% refund up to 24 hours before\./g, "Cancel free up to 24 hours before pickup for a full refund.")
        .replace(/You get a full refund up to (?:48|24) hours before pickup and 50% up to 24 hours before\./g, "You get a full refund up to 24 hours before pickup.")
        .replace(/Free cancellation up to 48 hours/g, "Free cancellation up to 24 hours")
        .replace(/48 hours or more before pickup/g, "24 hours or more before pickup")
        .replace(/cancel free up to 48 hours before pickup/g, "cancel free up to 24 hours before pickup")
        .replace(/Up to 48 hours before pickup you can cancel free/g, "Up to 24 hours before pickup you can cancel free")
        .replace(/Within 48 hours of pickup, a date change/g, "Within 24 hours of pickup, a date change")
        .replace(/Within 48 hours, a date change/g, "Within 24 hours, a date change")
    );
  }
}

// 13. Fix WKO on /about/ (D6) and unify TourlyTransfer e.U. across all fragments (2.6)
{
  replaceTextInNode(frags["b55a3cb176163c398194"], (s) =>
    s.replace(
      "Official Partner of the Vienna Chamber of Commerce (WKO)",
      "Member of the Vienna Chamber of Commerce (WKO)"
    )
  );
  for (const root of Object.values(frags)) {
    replaceTextInNode(root, (s) =>
      s
        .replace(/We are TourlyTransfer e\.U\./g, "We are Gurwinder Kang, trading as TourlyTransfer")
        .replace(/run by TourlyTransfer e\.U\./g, "run by Gurwinder Kang, trading as TourlyTransfer")
        .replace(/TourlyTransfer e\.U\./g, "TourlyTransfer")
    );
  }
}

// 14. Ensure "Plan your journey" (#booking) widget is in the same position (right after .page-hero)
//     across all service pages missing it, with full script + dialog wiring in content/pages.json,
//     and include the hidden-unless-day-trip extraField on Home.
{
  const bookingTemplate = frags["a3ba20a3d167774450e2"]?.children?.find(
    (c) => c?.tag === "section" && c?.attrs?.id === "booking"
  );
  if (bookingTemplate) {
    const serviceRoutesToEquip = [
      "/airport-transfer/",
      "/hourly-chauffeur/",
      "/chauffeur-service/",
      "/austria-private-transfers/",
      "/corporate-chauffeur/",
      "/event-transportation/",
      "/services/",
    ];
    for (const route of serviceRoutesToEquip) {
      const pageEntry = pages[route];
      if (!pageEntry) continue;
      const mainPart = pageEntry.parts?.find((p) => p.kind === "main")?.fragment;
      const mainFrag = mainPart ? frags[mainPart] : null;
      if (mainFrag && Array.isArray(mainFrag.children)) {
        const alreadyHasBooking = mainFrag.children.some(
          (c) => c?.tag === "section" && c?.attrs?.id === "booking"
        );
        if (!alreadyHasBooking) {
          const heroIdx = mainFrag.children.findIndex(
            (c) => c?.tag === "section" && String(c?.attrs?.class || "").includes("page-hero")
          );
          const clonedBooking = JSON.parse(JSON.stringify(bookingTemplate));
          if (heroIdx >= 0) mainFrag.children.splice(heroIdx + 1, 0, clonedBooking);
          else mainFrag.children.unshift(clonedBooking);
        }
      }
      pageEntry.scripts = ["site.js", "data.js", "app.js"];
      const requiredExtraParts = [
        { kind: "button", fragment: "3bf4c051196f05499815" },
        { kind: "dialog", fragment: "adea026a3b8e2b4901fc" },
        { kind: "dialog", fragment: "332b177de40f86ce577d" },
      ];
      for (const req of requiredExtraParts) {
        if (!pageEntry.parts.some((p) => p.fragment === req.fragment)) {
          pageEntry.parts.push(req);
        }
      }
    }
  }

  // Add extraField inside Home #tripForm (revealed on Day Trip tab by app.js)
  const home = frags["b61258c2e33affe90f2f"];
  const homeTripForm = findAll(home, (n) => n.tag === "form" && n.attrs?.id === "tripForm")[0];
  if (homeTripForm && !findAll(homeTripForm, (n) => n.attrs?.id === "extraTime").length) {
    const footIdx = homeTripForm.children.findIndex(
      (c) => c?.attrs?.class === "booking-foot"
    );
    const extraNode = {
      tag: "label",
      attrs: { class: "input-area extra-field", hidden: "" },
      children: [
        { tag: "span", attrs: {}, children: ["Extra time (optional)"] },
        {
          tag: "select",
          attrs: { id: "extraTime" },
          children: [
            { tag: "option", attrs: { value: "0" }, children: ["No extra time"] },
            { tag: "option", attrs: { value: "15" }, children: ["15 minutes"] },
            { tag: "option", attrs: { value: "30" }, children: ["30 minutes"] },
            { tag: "option", attrs: { value: "45" }, children: ["45 minutes"] },
            { tag: "option", attrs: { value: "60" }, children: ["60 minutes"] },
            { tag: "option", attrs: { value: "75" }, children: ["75 minutes"] },
            { tag: "option", attrs: { value: "90" }, children: ["90 minutes"] },
            { tag: "option", attrs: { value: "105" }, children: ["105 minutes"] },
            { tag: "option", attrs: { value: "120" }, children: ["120 minutes"] },
          ],
        },
      ],
    };
    if (footIdx >= 0) homeTripForm.children.splice(footIdx, 0, extraNode);
    else homeTripForm.children.push(extraNode);
  }
}

// 15. Ensure all 8 Day Trip pages display Extra hour: €65/h for all vehicles on vehicle cards & Booking terms
{
  const extraHrEur = catalog.day_trip_extra_hour_eur ?? 65;
  const extraCardLabel = `Extra hour: €${extraHrEur}/h (all vehicles)`;
  const extraTermsSentence = `Extra hours are €${extraHrEur} per hour across all vehicles.`;
  const dayTripFrags = [
    "fae95a46fe90125385e5", // hallstatt
    "a3ba20a3d167774450e2", // salzburg
    "2ae5a8679a8757beaf19", // wachau
    "7200f752fb2b9e30be56", // bratislava
    "579dac99cfb1bd3d89a3", // budapest
    "f1b77e8c295db9546acf", // prague
    "2f2362d5b9b4a32f10b3", // vienna sightseeing
    "359508b92b0cfdb7a1cf", // custom private tours
  ];
  for (const fk of dayTripFrags) {
    const frag = frags[fk];
    if (!frag) continue;
    for (const vPrice of findAll(frag, (n) => n.attrs?.class === "vehicle-detail-price")) {
      const hasPerVehicle = vPrice.children?.some(
        (c) => c?.tag === "span" && c?.children?.[0] === "Per vehicle"
      );
      if (!hasPerVehicle) continue;
      const alreadyHasExtra = vPrice.children?.some((c) =>
        JSON.stringify(c).includes("Extra hour:")
      );
      if (!alreadyHasExtra) {
        vPrice.children.push({
          tag: "span",
          attrs: { class: "extra-hour-rate", style: "margin-top:4px;font-size:12px;" },
          children: [extraCardLabel],
        });
      }
    }
    replaceTextInNode(frag, (s) => {
      if (
        s.startsWith("Booking terms:") &&
        !s.includes(`€${extraHrEur} per hour`)
      ) {
        return `${s} ${extraTermsSentence}`;
      }
      return s;
    });
  }
}

// 16. Sync complete Official Vienna Day Trip pricing across all 8 day-trip pages, Home & metadata
{
  const commonDayTripMap = (s) =>
    s
      .replace(/€650/g, "€595")
      .replace(/€680/g, "€595")
      .replace(/€490/g, "€416")
      .replace(/€390/g, "€223")
      .replace(/€750/g, "€528");

  for (const fk of [
    "b61258c2e33affe90f2f", // Home SSR fallback
    "fae95a46fe90125385e5", // Hallstatt
    "a3ba20a3d167774450e2", // Salzburg
    "2ae5a8679a8757beaf19", // Wachau
    "7200f752fb2b9e30be56", // Bratislava
    "579dac99cfb1bd3d89a3", // Budapest
    "f1b77e8c295db9546acf", // Prague
    "2f2362d5b9b4a32f10b3", // Vienna sightseeing
    "359508b92b0cfdb7a1cf", // Custom private tours
  ]) {
    replaceTextInNode(frags[fk], commonDayTripMap);
  }

  replaceTextInNode(frags["fae95a46fe90125385e5"], (s) => s.replace(/€697/g, "€637"));
  replaceTextInNode(frags["a3ba20a3d167774450e2"], (s) => s.replace(/€720/g, "€637"));
  replaceTextInNode(frags["2ae5a8679a8757beaf19"], (s) => s.replace(/€530/g, "€445"));
  replaceTextInNode(frags["7200f752fb2b9e30be56"], (s) =>
    s.replace(/€405/g, "€238").replace(/€463/g, "€296")
  );
  replaceTextInNode(frags["f1b77e8c295db9546acf"], (s) =>
    s.replace(/€785/g, "€564").replace(/€850/g, "€708")
  );

  if (pages["/bratislava-day-trip/"]?.description) {
    pages["/bratislava-day-trip/"].description = pages["/bratislava-day-trip/"].description.replace(
      "€390",
      "€223"
    );
  }
}

// 17. Complete /faq/ (f9465e5a0aff84eb26d5) to match tourlytransfer.com/faq (category filters, 14 structured Q&As, 3 concierge cards & highlights)
{
  const faq = frags["f9465e5a0aff84eb26d5"];
  const faqItems = [
    ["Pricing", "Pricing", "Is the price fixed before I book?", "Yes, 100% guaranteed. The price displayed when you calculate your journey is the exact, final amount you pay. It includes all Austrian taxes, fuel, highway vignettes, airport parking charges, and flight delay buffer time. There are never unexpected meter surcharges or surge prices during peak traffic hours."],
    ["Airport", "Airport", "What happens if my flight is delayed?", "We monitor all incoming commercial and private flights in real time using official radar telemetry. If your flight arrives early or is delayed by several hours, your pickup schedule automatically adjusts without any penalty or extra fee. Your complimentary 60-minute waiting time only starts once your flight actually touches down at Vienna International Airport (VIE)."],
    ["Airport", "Airport", "Where will my chauffeur meet me at Vienna Airport?", "Your chauffeur will be waiting inside the terminal arrivals hall immediately after the baggage reclaim exit doors, holding an elegant digital or physical name board with your name or corporate logo. Prior to your landing, you will receive an automated SMS / WhatsApp containing your chauffeur's direct mobile number and photo for seamless coordination."],
    ["Airport", "Airport", "What is your waiting time policy and additional waiting rates?", "All airport pickups include 60 minutes of complimentary waiting time from the moment your aircraft lands, allowing ample time for immigration and baggage collection. For hotel, office, or residential pickups in Vienna, 15 minutes of complimentary waiting time is included. Additional standby waiting time beyond the free window is billed in transparent 15-minute increments (€55/hour for Mercedes-Benz E-Class, €65/hour for Mercedes-Benz V-Class, and €85/hour for Mercedes-Benz S-Class; €65/hour across all vehicles for private day-trip extra hours)."],
    ["Child Safety", "Child Safety", "Can you provide child seats?", "Child safety seats (infant capsules, toddler seats, and booster seats) are available on request for €10 per seat. Under Austrian road safety law (ECE R44/04 and R129 i-Size), children under 14 years old and under 135 cm in height must use an approved child restraint. We provide certified infant carriers (Group 0+), forward/rear-facing toddler seats (Group 1/2), and booster cushions (Group 3). Please specify your child's age or weight when booking."],
    ["Child Safety", "Child Safety", "Can you provide multiple child seats in one vehicle?", "Yes, our executive Mercedes-Benz V-Class luxury vans comfortably accommodate up to 3 or 4 child safety seats simultaneously with dedicated ISOFIX anchor points. For executive sedans (E-Class, S-Class, EQS), up to two child seats can be installed in the outer rear seats."],
    ["Child Safety", "Child Safety", "Are child seats installed before pickup?", "Always. Your chauffeur verifies the seat's ISOFIX anchorage and safety harnesses during the vehicle pre-departure inspection before arriving at your pickup location. You do not have to spend time installing seats at the airport curb."],
    ["Luggage & Comfort", "Luggage", "Will our luggage and stroller fit?", "Our Mercedes-Benz E-Class, S-Class, and EQS sedans accommodate up to 2 large 23kg suitcases plus 2 carry-ons or a folded compact stroller. If you are travelling with 3 or more large suitcases, full-size prams, golf bags, or ski equipment, we recommend our Mercedes-Benz V-Class, which easily accommodates up to 7 large suitcases and multiple folded strollers."],
    ["Luggage & Comfort", "Comfort", "Can we take breaks during a long-distance transfer?", "Certainly. On private transfers between cities (such as Vienna to Salzburg, Budapest, Graz, or Prague), you are welcome to request brief comfort stops at premium Austrian motorway service lounges or arrange scenic sightseeing detours (such as Melk Abbey or Lednice Castle). Simply inform your chauffeur or request this during booking."],
    ["Licensing & Routes", "Licensing", "Are TourlyTransfer and its chauffeurs licensed?", "Yes, fully licensed and accredited. TourlyTransfer operates under official Austrian commercial passenger concession regulations granted by the Austrian Economic Chamber (WKO Concessionaire 443655). Every chauffeur holds a professional passenger transport license (Taxilenkerausweis / Mietwagenlenker), clean background check, and undergoes rigorous discretion training."],
    ["Licensing & Routes", "Licensing", "Is your passenger transport service insured?", "Yes, comprehensive commercial passenger liability insurance covers every vehicle and occupant under strict Austrian federal transport statutes. You and your luggage are protected throughout the entire duration of the journey across all EU member states."],
    ["Licensing & Routes", "Routes", "Do you provide transfers from Vienna to other European cities?", "Yes, we provide direct private cross-border transfers from Vienna to Budapest, Bratislava, Prague, Munich, Zurich, Ljubljana, and ski resorts across the Austrian Alps (Kitzbühel, Zell am See, St. Anton). Enjoy door-to-door luxury without train delays or airport security lines."],
    ["Pricing", "Pricing", "Can I book a Vienna chauffeur by the hour?", "Yes, our as-directed hourly service is available from a 2-hour minimum booking. Your dedicated Mercedes-Benz and private chauffeur remain on continuous standby for multiple meetings, shopping trips, diplomatic summits, or evening galas, with rates from €55/hour for E-Class, €65/hour for V-Class, and €85/hour for S-Class VIP."],
    ["Luggage & Comfort", "Comfort", "Is free Wi-Fi available in the vehicle?", "Yes, every vehicle in our fleet is equipped with high-speed mobile Wi-Fi, multi-device USB-C and Apple Lightning fast chargers, and complimentary chilled Austrian mineral water for your convenience."],
  ];

  const heroContent = findAll(faq, (n) => n.attrs?.class === "wrap page-hero-content")[0];
  if (heroContent && !findAll(heroContent, (n) => n.attrs?.class === "page-facts hero-badges-row").length) {
    heroContent.children.push({
      tag: "p",
      attrs: { class: "hero-trust", style: "margin-top:16px;font-size:13px;color:#dcecf9;" },
      children: ["100% Fixed Transparent Fares · Automatic Flight Delay Tracking · Certified Child Seats (€10 per seat) · Official WKO Concessionaire 443655"],
    });
  }

  const faqDir = findAll(faq, (n) => n.attrs?.id === "faq-directory")[0];
  if (faqDir?.children?.[0]) {
    const wrap = faqDir.children[0];
    const headNode = wrap.children.find((c) => c?.attrs?.class === "page-section-head");
    const filters = [
      ["All", "All Questions (14)", true],
      ["Airport", "Airport & Flights", false],
      ["Pricing", "Pricing & Booking", false],
      ["Child Safety", "Child Seats & Families", false],
      ["Luggage & Comfort", "Luggage & Comfort", false],
      ["Licensing & Routes", "Licensing & Routes", false],
    ];
    wrap.children = [
      ...(headNode ? [headNode] : []),
      {
        tag: "div",
        attrs: { class: "filterbar", role: "tablist", "aria-label": "Filter FAQ categories" },
        children: filters.map(([val, label, active]) => ({
          tag: "button",
          attrs: {
            type: "button",
            class: active ? "filter-button active" : "filter-button",
            "data-faq-filter": val,
          },
          children: [label],
        })),
      },
      {
        tag: "div",
        attrs: { class: "inner-faq" },
        children: faqItems.map(([cat, badge, q, a], idx) => ({
          tag: "details",
          attrs: {
            "data-faq-category": cat,
            ...(idx < 2 ? { open: "" } : {}),
          },
          children: [
            {
              tag: "summary",
              attrs: {},
              children: [
                { tag: "span", attrs: { class: "faq-cat-badge" }, children: [badge] },
                q,
              ],
            },
            { tag: "p", attrs: {}, children: [a] },
          ],
        })),
      },
    ];
  }

  const concierge = findAll(faq, (n) => n.attrs?.id === "concierge-support")[0];
  if (concierge?.children?.[0]) {
    const wrap = concierge.children[0];
    const headNode = wrap.children.find((c) => c?.attrs?.class === "page-section-head");
    wrap.children = [
      ...(headNode ? [headNode] : []),
      {
        tag: "div",
        attrs: { class: "detail-card-grid" },
        children: [
          {
            tag: "article",
            attrs: { class: "detail-card" },
            children: [
              { tag: "span", attrs: { class: "detail-card-kicker" }, children: ["24/7 INSTANT CHAT"] },
              { tag: "h3", attrs: {}, children: ["WhatsApp Live Chat"] },
              { tag: "p", attrs: { style: "flex:1;" }, children: ["Get immediate answers regarding flight arrivals, child seat setups, or custom multi-vehicle conference fleets."] },
              { tag: "a", attrs: { class: "btn dark", style: "margin-top:auto;align-self:flex-start;", href: "https://wa.me/436766663733", target: "_blank", rel: "noopener noreferrer" }, children: ["Message 24/7 →"] },
            ],
          },
          {
            tag: "article",
            attrs: { class: "detail-card" },
            children: [
              { tag: "span", attrs: { class: "detail-card-kicker" }, children: ["VIENNA DISPATCH"] },
              { tag: "h3", attrs: {}, children: ["Phone Hotline"] },
              { tag: "p", attrs: { style: "flex:1;" }, children: ["Direct telephone line to our Vienna dispatch desk for last-minute airport bookings or immediate assistance."] },
              { tag: "a", attrs: { class: "btn dark", style: "margin-top:auto;align-self:flex-start;", href: "tel:+436766663733" }, children: ["Call +43 676 6663733 →"] },
            ],
          },
          {
            tag: "article",
            attrs: { class: "detail-card" },
            children: [
              { tag: "span", attrs: { class: "detail-card-kicker" }, children: ["BESPOKE ITINERARIES"] },
              { tag: "h3", attrs: {}, children: ["Written Request"] },
              { tag: "p", attrs: { style: "flex:1;" }, children: ["Submit custom corporate RFPs, intercity routes, or multi-day European tour manifests with itemized VAT invoicing."] },
              { tag: "a", attrs: { class: "btn dark", style: "margin-top:auto;align-self:flex-start;", href: "/contact/" }, children: ["Contact Form →"] },
            ],
          },
        ],
      },
    ];
  }

  const faqCta = findAll(faq, (n) => n.attrs?.id === "faq-cta")[0];
  if (faqCta?.children?.[0]?.children?.[0]) {
    const left = faqCta.children[0].children[0];
    if (!JSON.stringify(left).includes("Official WKO Concession 443655")) {
      left.children.push({
        tag: "p",
        attrs: { style: "margin-top:12px;font-size:13px;opacity:0.9;" },
        children: ["Official WKO Concession 443655 · 60-Min Airport Waiting Included · Certified Child Seats (€10 per seat) · Free Cancellation 24h+"],
      });
    }
  }
  // Move .extra-field inside .booking-fields (right before .date-input) and keep hidden by default
  // so Transfer & Hourly tabs stay single-row and Day Trip aligns in a balanced grid
  for (const root of Object.values(frags)) {
    for (const form of findAll(root, (n) => n.tag === "form" && n.attrs?.id === "tripForm")) {
      const bf = findAll(form, (n) => String(n.attrs?.class || "").includes("booking-fields"))[0];
      const existingExtra = findAll(form, (n) => String(n.attrs?.class || "").includes("extra-field"))[0];
      if (!bf || !existingExtra) continue;
      // Remove from direct children of form if present there
      form.children = (form.children || []).filter((c) => c !== existingExtra);
      // Configure label & hidden state
      existingExtra.attrs = { class: "input-area extra-field", hidden: "" };
      if (existingExtra.children?.[0]?.tag === "span") {
        existingExtra.children[0].children = ["Extra time (optional)"];
      }
      const exSel = findAll(existingExtra, (n) => n.tag === "select" && n.attrs?.id === "extraTime")[0];
      if (exSel) {
        exSel.children = [0, 15, 30, 45, 60, 75, 90, 105, 120].map((v) => ({
          tag: "option",
          attrs: { value: String(v) },
          children: [v === 0 ? "No extra time" : `${v} minutes`],
        }));
      }
      if (!bf.children.includes(existingExtra)) {
        const dateIdx = bf.children.findIndex((c) => String(c?.attrs?.class || "").includes("date-input"));
        if (dateIdx >= 0) bf.children.splice(dateIdx, 0, existingExtra);
        else bf.children.push(existingExtra);
      }
    }
  }
}

// 18. Make header dropdown carets aria-hidden crisp spans
{
  const hdr = frags["38aeb547d855d427204c"];
  if (hdr) {
    for (const btn of findAll(hdr, (n) => /(?:nav-trigger|language-button)/.test(n.attrs?.class || ""))) {
      for (const sp of btn.children || []) {
        if (sp && typeof sp === "object" && sp.tag === "span") {
          sp.attrs = { ...(sp.attrs || {}), "aria-hidden": "true" };
          sp.children = [];
        }
      }
    }
  }
}

fs.writeFileSync("content/pages.json", JSON.stringify(pages, null, 2) + "\n", "utf8");
fs.writeFileSync("content/fragments.json", JSON.stringify(frags, null, 2) + "\n", "utf8");
console.log("Pricing catalog sync & policy updates completed cleanly.");
