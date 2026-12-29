import fs from "node:fs";
import path from "node:path";
import type { RowDataPacket } from "mysql2/promise";
import {
  BACKUPS_DIR,
  dbExecute,
  dbQuery,
  ensureDataDirs,
  isDbConfigured,
  LOGS_DIR,
  readJsonCache,
  writeJsonCache,
} from "./db";
import type { EnquiryRecord } from "./booking-common";

// ---------------- BOOKINGS ----------------

export interface BookingRecord {
  id: string;
  session_id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  tab: string;
  vehicle: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  price: number;
  flight: string;
  passengers: string;
  luggage: string;
  luggageNotes: string;
  babySeat: boolean;
  childSeatDetails: string;
  status: string;
  admin_notes: string;
  source: string;
  recorded_at: string;
}

export async function getAllBookings(): Promise<BookingRecord[]> {
  interface BookingRow extends RowDataPacket {
    id: string;
    session_id: string | null;
    name: string | null;
    email: string | null;
    phone: string | null;
    service: string | null;
    tab: string | null;
    vehicle: string | null;
    pickup: string | null;
    dropoff: string | null;
    date: string | null;
    time: string | null;
    price: number | string | null;
    flight: string | null;
    passengers: string | null;
    luggage: string | null;
    luggage_notes: string | null;
    baby_seat: number | null;
    child_seat_details: string | null;
    status: string | null;
    admin_notes: string | null;
    source: string | null;
    recorded_at: Date | string | null;
  }

  const rows = await dbQuery<BookingRow[]>("SELECT * FROM `bookings` ORDER BY `recorded_at` DESC");
  if (rows && rows.length > 0) {
    return rows.map((r) => ({
      id: r.id,
      session_id: r.session_id || "",
      name: r.name || "Guest Passenger",
      email: r.email || "",
      phone: r.phone || "",
      service: r.service || "Airport Transfer",
      tab: r.tab || "",
      vehicle: r.vehicle || "Mercedes-Benz E-Class",
      pickup: r.pickup || "Vienna",
      dropoff: r.dropoff || "Destination",
      date: r.date || "",
      time: r.time || "",
      price: Number(r.price ?? 0) || 0,
      flight: r.flight || "",
      passengers: r.passengers || "1-2",
      luggage: r.luggage || "1-2",
      luggageNotes: r.luggage_notes || "",
      babySeat: Boolean(r.baby_seat),
      childSeatDetails: r.child_seat_details || "",
      status: r.status || "NEW",
      admin_notes: r.admin_notes || "",
      source: r.source || "",
      recorded_at: r.recorded_at ? new Date(r.recorded_at).toISOString() : new Date().toISOString(),
    }));
  }

  // Fallback to local log files
  const logFile = path.join(LOGS_DIR, "bookings.log");
  const notifiedFile = path.join(LOGS_DIR, "notified-sessions.log");
  const metaOverrides = readJsonCache<Record<string, { status?: string; notes?: string }>>(
    "booking-meta.json",
    {}
  );

  const notifiedSet = new Set(
    fs.existsSync(notifiedFile)
      ? fs.readFileSync(notifiedFile, "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
      : []
  );

  const list: BookingRecord[] = [];
  if (fs.existsSync(logFile)) {
    const lines = fs.readFileSync(logFile, "utf8").split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      try {
        const d = JSON.parse(line) as Record<string, unknown>;
        const sessionId = String(d.session_id || "");
        const id = sessionId || "BK-" + Buffer.from(line).toString("hex").slice(0, 10);
        let status = "NEW";
        if (sessionId && notifiedSet.has(sessionId)) status = "PAID";
        else if (d.type === "checkout_session_created" || d.source === "checkout_redirect") status = "PENDING";
        const meta = metaOverrides[id];
        if (meta?.status) status = meta.status;

        list.push({
          id,
          session_id: sessionId,
          name: String(d.name || "Guest Passenger"),
          email: String(d.email || ""),
          phone: String(d.phone || ""),
          service: String(d.service || (d.tab === "airport" ? "Airport Transfer" : "City-to-City")),
          tab: String(d.tab || ""),
          vehicle: String(d.vehicle || "Mercedes-Benz E-Class"),
          pickup: String(d.pickupExact || d.pickup || "Vienna"),
          dropoff: String(d.dropoffExact || d.dropoff || "Destination"),
          date: String(d.date || ""),
          time: String(d.time || ""),
          price: Number(d.price || 0) || 0,
          flight: String(d.flight || ""),
          passengers: String(d.passengers || "1-2"),
          luggage: String(d.luggage || "1-2"),
          luggageNotes: String(d.luggageNotes || ""),
          babySeat: Boolean(d.babySeat),
          childSeatDetails: String(d.childSeatDetails || ""),
          status,
          admin_notes: meta?.notes || "",
          source: String(d.source || ""),
          recorded_at: String(d.recorded_at || new Date().toISOString()),
        });
      } catch {
        // skip malformed line
      }
    }
  }
  return list.sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
}

export async function updateBookingStatus(
  id: string,
  status: string,
  adminNotes = ""
): Promise<boolean> {
  await dbExecute(
    "UPDATE `bookings` SET `status` = ?, `admin_notes` = ?, `updated_at` = NOW() WHERE `id` = ? OR `session_id` = ?",
    [status, adminNotes, id, id]
  );
  const meta = readJsonCache<Record<string, { status: string; notes: string; updated_at: string }>>(
    "booking-meta.json",
    {}
  );
  meta[id] = { status, notes: adminNotes, updated_at: new Date().toISOString() };
  writeJsonCache("booking-meta.json", meta);
  return true;
}

export async function getBookingStats() {
  const bookings = await getAllBookings();
  let totalRevenue = 0;
  let airportCount = 0;
  let intercityCount = 0;
  let paidCount = 0;

  for (const b of bookings) {
    totalRevenue += b.price;
    if (b.status === "PAID") paidCount++;
    const lower = `${b.service} ${b.tab}`.toLowerCase();
    if (lower.includes("airport")) airportCount++;
    else intercityCount++;
  }

  return {
    total_count: bookings.length,
    total_revenue: totalRevenue,
    airport_count: airportCount,
    intercity_count: intercityCount,
    paid_count: paidCount,
    recent_bookings: bookings.slice(0, 6),
  };
}

// ---------------- ENQUIRIES ----------------

export async function getAllEnquiries(): Promise<EnquiryRecord[]> {
  interface EnqRow extends RowDataPacket {
    id: string;
    reference: string;
    name: string;
    email: string;
    phone: string | null;
    service: string | null;
    route: string | null;
    date: string | null;
    time: string | null;
    pax: number | null;
    vehicle: string | null;
    status: string | null;
    quote_amount: number | string | null;
    notes: string | null;
    created_at: Date | string;
  }

  const rows = await dbQuery<EnqRow[]>("SELECT * FROM `enquiries` ORDER BY `created_at` DESC");
  if (rows && rows.length > 0) {
    return rows.map((r) => ({
      id: r.id,
      reference: r.reference,
      name: r.name,
      email: r.email,
      phone: r.phone || "",
      service: r.service || "",
      route: r.route || "",
      date: r.date || "",
      time: r.time || "",
      pax: Number(r.pax ?? 1),
      vehicle: r.vehicle || "",
      status: r.status || "NEW",
      quote_amount: Number(r.quote_amount ?? 0),
      notes: r.notes || "",
      created_at: r.created_at ? new Date(r.created_at).toISOString().slice(0, 19).replace("T", " ") : "",
    }));
  }
  return readJsonCache<EnquiryRecord[]>("enquiries.json", []);
}

export async function updateEnquiry(
  id: string,
  status: string,
  notes: string,
  quoteAmount?: number
): Promise<boolean> {
  if (typeof quoteAmount === "number" && !Number.isNaN(quoteAmount)) {
    await dbExecute(
      "UPDATE `enquiries` SET `status` = ?, `notes` = ?, `quote_amount` = ?, `updated_at` = NOW() WHERE `id` = ?",
      [status, notes, quoteAmount, id]
    );
  } else {
    await dbExecute(
      "UPDATE `enquiries` SET `status` = ?, `notes` = ?, `updated_at` = NOW() WHERE `id` = ?",
      [status, notes, id]
    );
  }
  const items = readJsonCache<EnquiryRecord[]>("enquiries.json", []);
  const target = items.find((i) => i.id === id);
  if (target) {
    target.status = status;
    target.notes = notes;
    if (typeof quoteAmount === "number" && !Number.isNaN(quoteAmount)) target.quote_amount = quoteAmount;
    writeJsonCache("enquiries.json", items);
  }
  return true;
}

export async function deleteEnquiry(id: string): Promise<boolean> {
  await dbExecute("DELETE FROM `enquiries` WHERE `id` = ?", [id]);
  const items = readJsonCache<EnquiryRecord[]>("enquiries.json", []);
  writeJsonCache(
    "enquiries.json",
    items.filter((i) => i.id !== id)
  );
  return true;
}

// ---------------- FLEET ----------------

export interface FleetItem {
  id: string;
  name: string;
  category: string;
  badge: string;
  passengers: number;
  luggage: number;
  image: string;
  description: string;
  features: string[];
  status: string;
}

export async function getFleetData(): Promise<FleetItem[]> {
  interface FleetRow extends RowDataPacket {
    id: string;
    name: string;
    category: string | null;
    badge: string | null;
    passengers: number | null;
    luggage: number | null;
    image: string | null;
    description: string | null;
    features_json: string | null;
    status: string | null;
  }

  const rows = await dbQuery<FleetRow[]>("SELECT * FROM `fleet` ORDER BY `sort_order` ASC, `id` ASC");
  if (rows && rows.length > 0) {
    return rows.map((r) => {
      let features: string[] = [];
      try {
        const parsed = r.features_json ? JSON.parse(r.features_json) : [];
        if (Array.isArray(parsed)) features = parsed;
      } catch {
        features = [];
      }
      return {
        id: r.id,
        name: r.name,
        category: r.category || "SEDANS",
        badge: r.badge || "",
        passengers: Number(r.passengers ?? 3),
        luggage: Number(r.luggage ?? 2),
        image: r.image || "assets/s-class.webp",
        description: r.description || "",
        features,
        status: r.status || "ACTIVE",
      };
    });
  }
  return readJsonCache<FleetItem[]>("fleet.json", []);
}

export async function saveFleetVehicle(v: FleetItem): Promise<FleetItem[]> {
  const id = v.id || v.name.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  const record: FleetItem = { ...v, id };

  await dbExecute(
    `INSERT INTO \`fleet\` (\`id\`, \`name\`, \`category\`, \`badge\`, \`passengers\`, \`luggage\`, \`image\`, \`description\`, \`features_json\`, \`status\`, \`updated_at\`)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE
       \`name\` = VALUES(\`name\`),
       \`category\` = VALUES(\`category\`),
       \`badge\` = VALUES(\`badge\`),
       \`passengers\` = VALUES(\`passengers\`),
       \`luggage\` = VALUES(\`luggage\`),
       \`image\` = VALUES(\`image\`),
       \`description\` = VALUES(\`description\`),
       \`features_json\` = VALUES(\`features_json\`),
       \`status\` = VALUES(\`status\`),
       \`updated_at\` = NOW()`,
    [
      record.id,
      record.name,
      record.category,
      record.badge,
      record.passengers,
      record.luggage,
      record.image,
      record.description,
      JSON.stringify(record.features),
      record.status,
    ]
  );

  const list = readJsonCache<FleetItem[]>("fleet.json", []);
  const idx = list.findIndex((item) => item.id === id);
  if (idx >= 0) list[idx] = record;
  else list.push(record);
  writeJsonCache("fleet.json", list);
  return getFleetData();
}

export async function deleteFleetVehicle(id: string): Promise<boolean> {
  await dbExecute("DELETE FROM `fleet` WHERE `id` = ?", [id]);
  const list = readJsonCache<FleetItem[]>("fleet.json", []);
  writeJsonCache(
    "fleet.json",
    list.filter((item) => item.id !== id)
  );
  return true;
}

// ---------------- SERVICES ----------------

export interface ServiceItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  base_price: string;
  pricing_type: string;
  summary: string;
  inclusions: string[];
  status: string;
}

export async function getServicesData(): Promise<ServiceItem[]> {
  interface ServiceRow extends RowDataPacket {
    id: string;
    name: string;
    slug: string | null;
    category: string | null;
    base_price: string | null;
    pricing_type: string | null;
    summary: string | null;
    inclusions_json: string | null;
    status: string | null;
  }
  const rows = await dbQuery<ServiceRow[]>(
    "SELECT * FROM `services` ORDER BY `sort_order` ASC, `id` ASC"
  );
  if (rows && rows.length > 0) {
    return rows.map((r) => {
      let inclusions: string[] = [];
      try {
        const parsed = r.inclusions_json ? JSON.parse(r.inclusions_json) : [];
        if (Array.isArray(parsed)) inclusions = parsed;
      } catch {
        inclusions = [];
      }
      return {
        id: r.id,
        name: r.name,
        slug: r.slug || "",
        category: r.category || "AIRPORT",
        base_price: r.base_price || "",
        pricing_type: r.pricing_type || "",
        summary: r.summary || "",
        inclusions,
        status: r.status || "PUBLISHED",
      };
    });
  }
  return readJsonCache<ServiceItem[]>("services.json", []);
}

export async function saveServiceItem(s: ServiceItem): Promise<ServiceItem[]> {
  const id = s.id || s.name.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  const record: ServiceItem = { ...s, id };

  await dbExecute(
    `INSERT INTO \`services\` (\`id\`, \`name\`, \`slug\`, \`category\`, \`base_price\`, \`pricing_type\`, \`summary\`, \`inclusions_json\`, \`status\`, \`updated_at\`)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE
       \`name\` = VALUES(\`name\`),
       \`slug\` = VALUES(\`slug\`),
       \`category\` = VALUES(\`category\`),
       \`base_price\` = VALUES(\`base_price\`),
       \`pricing_type\` = VALUES(\`pricing_type\`),
       \`summary\` = VALUES(\`summary\`),
       \`inclusions_json\` = VALUES(\`inclusions_json\`),
       \`status\` = VALUES(\`status\`),
       \`updated_at\` = NOW()`,
    [
      record.id,
      record.name,
      record.slug,
      record.category,
      record.base_price,
      record.pricing_type,
      record.summary,
      JSON.stringify(record.inclusions),
      record.status,
    ]
  );

  const list = readJsonCache<ServiceItem[]>("services.json", []);
  const idx = list.findIndex((item) => item.id === id);
  if (idx >= 0) list[idx] = record;
  else list.push(record);
  writeJsonCache("services.json", list);
  return getServicesData();
}

export async function deleteServiceItem(id: string): Promise<boolean> {
  await dbExecute("DELETE FROM `services` WHERE `id` = ?", [id]);
  const list = readJsonCache<ServiceItem[]>("services.json", []);
  writeJsonCache(
    "services.json",
    list.filter((item) => item.id !== id)
  );
  return true;
}

// ---------------- PRICING ROUTES ----------------

export interface PricingRouteItem {
  id?: number;
  route: string;
  dist: string;
  time: string;
  sedan: string;
  van: string;
  country: string;
}

const DEFAULT_PRICING_ROUTES: PricingRouteItem[] = [
  { route: "Vienna ⇋ Bratislava (Slovakia)", dist: "80 km", time: "1h 00m", sedan: "€120", van: "€320", country: "SK" },
  { route: "Vienna ⇋ Budapest (Hungary)", dist: "245 km", time: "2h 30m", sedan: "€450", van: "€640", country: "HU" },
  { route: "Vienna ⇋ Prague (Czech Republic)", dist: "330 km", time: "3h 30m", sedan: "€590", van: "€750", country: "CZ" },
  { route: "Vienna ⇋ Salzburg (Austria)", dist: "300 km", time: "3h 00m", sedan: "€595", van: "€680", country: "AT" },
  { route: "Vienna ⇋ Hallstatt (Austria)", dist: "290 km", time: "3h 20m", sedan: "€595", van: "€650", country: "AT" },
  { route: "Vienna ⇋ Graz (Austria)", dist: "200 km", time: "2h 10m", sedan: "€370", van: "€440", country: "AT" },
  { route: "Vienna ⇋ Wachau Valley (Austria)", dist: "90 km", time: "1h 30m", sedan: "€416", van: "€490", country: "AT" },
  { route: "Vienna Panoramic Sightseeing (Hourly)", dist: "25 km", time: "1h 00m", sedan: "€208", van: "€260", country: "AT" },
];

export async function getPricingRoutes(): Promise<PricingRouteItem[]> {
  interface PricingRow extends RowDataPacket {
    id: number;
    route: string;
    dist: string;
    time_estimate: string;
    sedan_price: string;
    van_price: string;
    country: string;
  }
  const rows = await dbQuery<PricingRow[]>(
    "SELECT `id`, `route`, `dist`, `time_estimate`, `sedan_price`, `van_price`, `country` FROM `pricing_routes` ORDER BY `id` ASC"
  );
  if (rows && rows.length > 0) {
    return rows.map((r) => ({
      id: r.id,
      route: r.route,
      dist: r.dist,
      time: r.time_estimate,
      sedan: r.sedan_price,
      van: r.van_price,
      country: r.country,
    }));
  }
  return readJsonCache<PricingRouteItem[]>("pricing_routes.json", DEFAULT_PRICING_ROUTES);
}

export async function savePricingRoute(item: PricingRouteItem): Promise<PricingRouteItem[]> {
  if (item.id) {
    await dbExecute(
      "UPDATE `pricing_routes` SET `route` = ?, `dist` = ?, `time_estimate` = ?, `sedan_price` = ?, `van_price` = ?, `country` = ? WHERE `id` = ?",
      [item.route, item.dist, item.time, item.sedan, item.van, item.country, item.id]
    );
  } else {
    await dbExecute(
      "INSERT INTO `pricing_routes` (`route`, `dist`, `time_estimate`, `sedan_price`, `van_price`, `country`, `created_at`) VALUES (?, ?, ?, ?, ?, ?, NOW())",
      [item.route, item.dist, item.time, item.sedan, item.van, item.country]
    );
  }
  return getPricingRoutes();
}

export async function deletePricingRoute(id: number): Promise<boolean> {
  await dbExecute("DELETE FROM `pricing_routes` WHERE `id` = ?", [id]);
  return true;
}

// ---------------- REVIEWS ----------------

export interface ReviewsConfig {
  google_rating: number;
  total_reviews: number;
  google_maps_url: string;
  show_badge_on_site: boolean;
  min_stars_displayed: number;
}

export interface ReviewItem {
  id: string;
  author: string;
  country: string;
  date: string;
  rating: number | null;
  trip: string;
  vehicle: string;
  content: string;
  status: string;
  group?: string;
}

export async function getReviewsData(): Promise<{ config: ReviewsConfig; items: ReviewItem[] }> {
  const defaultCfg: ReviewsConfig = {
    google_rating: 4.9,
    total_reviews: 90,
    google_maps_url: "https://maps.app.goo.gl/tourlytransfer",
    show_badge_on_site: false,
    min_stars_displayed: 5,
  };

  const cached = readJsonCache<{ config?: ReviewsConfig; items?: ReviewItem[] }>("reviews.json", {});

  interface SettingRow extends RowDataPacket {
    setting_value: string;
  }
  interface ReviewRow extends RowDataPacket {
    id: string;
    author: string;
    country: string | null;
    date: Date | string | null;
    rating: number | null;
    trip: string | null;
    vehicle: string | null;
    content: string | null;
    status: string | null;
  }

  const cfgRows = await dbQuery<SettingRow[]>(
    "SELECT `setting_value` FROM `site_settings` WHERE `setting_key` = 'reviews_config' LIMIT 1"
  );
  let config = cached.config || defaultCfg;
  if (cfgRows && cfgRows[0]?.setting_value) {
    try {
      config = JSON.parse(cfgRows[0].setting_value) as ReviewsConfig;
    } catch {
      // keep default
    }
  }

  const revRows = await dbQuery<ReviewRow[]>(
    "SELECT * FROM `reviews` ORDER BY `sort_order` ASC, `date` DESC"
  );
  if (revRows && revRows.length > 0) {
    const cacheMap = new Map((cached.items || []).map((i) => [i.id, i]));
    const items: ReviewItem[] = revRows.map((r) => {
      const c = cacheMap.get(r.id);
      const dateStr = r.date
        ? r.date instanceof Date
          ? r.date.toISOString().slice(0, 10)
          : String(r.date).slice(0, 10)
        : "";
      return {
        id: r.id,
        author: r.author,
        country: c?.country ?? (r.country || ""),
        date: c?.date ?? dateStr,
        rating: c?.rating ?? (r.rating || 5),
        trip: c?.trip ?? (r.trip || ""),
        vehicle: c?.vehicle ?? (r.vehicle || ""),
        content: c?.content ?? (r.content || ""),
        status: r.status || "PUBLISHED",
        group: c?.group || "reviews",
      };
    });
    return { config, items };
  }

  return { config, items: cached.items || [] };
}

export async function saveReviewsConfig(cfg: ReviewsConfig): Promise<void> {
  await dbExecute(
    `INSERT INTO \`site_settings\` (\`setting_key\`, \`setting_value\`, \`updated_at\`)
     VALUES ('reviews_config', ?, NOW())
     ON DUPLICATE KEY UPDATE \`setting_value\` = VALUES(\`setting_value\`), \`updated_at\` = NOW()`,
    [JSON.stringify(cfg)]
  );
  const data = await getReviewsData();
  data.config = cfg;
  writeJsonCache("reviews.json", data);
}

export async function saveReviewItem(item: ReviewItem): Promise<void> {
  const id = item.id || `rev-${Date.now()}`;
  const dateVal = item.date || new Date().toISOString().slice(0, 10);

  await dbExecute(
    `INSERT INTO \`reviews\` (\`id\`, \`author\`, \`country\`, \`date\`, \`rating\`, \`trip\`, \`vehicle\`, \`content\`, \`status\`, \`updated_at\`)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE
       \`author\` = VALUES(\`author\`),
       \`country\` = VALUES(\`country\`),
       \`date\` = VALUES(\`date\`),
       \`rating\` = VALUES(\`rating\`),
       \`trip\` = VALUES(\`trip\`),
       \`vehicle\` = VALUES(\`vehicle\`),
       \`content\` = VALUES(\`content\`),
       \`status\` = VALUES(\`status\`),
       \`updated_at\` = NOW()`,
    [
      id,
      item.author,
      item.country,
      dateVal,
      item.rating ?? 5,
      item.trip,
      item.vehicle,
      item.content,
      item.status,
    ]
  );

  const cached = readJsonCache<{ config?: ReviewsConfig; items?: ReviewItem[] }>("reviews.json", {});
  const items = cached.items || [];
  const idx = items.findIndex((i) => i.id === id);
  const updated: ReviewItem = { ...item, id, date: dateVal };
  if (idx >= 0) items[idx] = updated;
  else items.unshift(updated);
  writeJsonCache("reviews.json", { config: cached.config, items });
}

export async function deleteReviewItem(id: string): Promise<void> {
  await dbExecute("DELETE FROM `reviews` WHERE `id` = ?", [id]);
  const cached = readJsonCache<{ config?: ReviewsConfig; items?: ReviewItem[] }>("reviews.json", {});
  writeJsonCache("reviews.json", {
    config: cached.config,
    items: (cached.items || []).filter((i) => i.id !== id),
  });
}

// ---------------- BLOG POSTS ----------------

export interface BlogPostItem {
  id?: number;
  slug: string;
  title: string;
  meta_title: string;
  meta_desc: string;
  focus_keyword: string;
  category: string;
  read_time: string;
  image: string;
  image_alt: string;
  author: string;
  date: string;
  status: string;
  content?: string;
  schema_json?: string;
}

export async function listAllBlogs(): Promise<BlogPostItem[]> {
  interface BlogRow extends RowDataPacket {
    id: number;
    slug: string;
    title: string;
    meta_title: string | null;
    meta_desc: string | null;
    focus_keyword: string | null;
    category: string | null;
    read_time: string | null;
    featured_image: string | null;
    featured_image_alt: string | null;
    author: string | null;
    publish_date: Date | string;
    status: string;
  }

  const rows = await dbQuery<BlogRow[]>(
    "SELECT `id`, `slug`, `title`, `meta_title`, `meta_desc`, `focus_keyword`, `category`, `read_time`, `featured_image`, `featured_image_alt`, `author`, `publish_date`, `status` FROM `blog_posts` ORDER BY `publish_date` DESC, `id` DESC"
  );

  if (rows && rows.length > 0) {
    return rows.map((r) => ({
      id: r.id,
      slug: r.slug.startsWith("blog-") ? r.slug : `blog-${r.slug}`,
      title: r.title,
      meta_title: r.meta_title || r.title,
      meta_desc: r.meta_desc || "",
      focus_keyword: r.focus_keyword || "",
      category: r.category || "Travel Guides",
      read_time: r.read_time || "5 min read",
      image: r.featured_image || "assets/hero.webp",
      image_alt: r.featured_image_alt || r.title,
      author: r.author || "TourlyTransfer Concierge",
      date:
        r.publish_date instanceof Date
          ? r.publish_date.toISOString().slice(0, 10)
          : String(r.publish_date).slice(0, 10),
      status: r.status || "PUBLISHED",
    }));
  }

  // Fallback from Next.js content/pages.json
  try {
    const pagesPath = path.join(process.cwd(), "content", "pages.json");
    const pages = JSON.parse(fs.readFileSync(pagesPath, "utf8")) as Record<
      string,
      { title: string; description: string }
    >;
    return Object.entries(pages)
      .filter(([route]) => route.startsWith("/blog-") && route.endsWith(".html"))
      .map(([route, p]) => {
        const slug = route.slice(1, -5);
        return {
          slug,
          title: p.title.split("|")[0].trim(),
          meta_title: p.title,
          meta_desc: p.description,
          focus_keyword: "",
          category: "Travel Guides",
          read_time: "5 min read",
          image: "assets/hero.webp",
          image_alt: p.title,
          author: "TourlyTransfer Concierge",
          date: "2026-12-01",
          status: "PUBLISHED",
        };
      });
  } catch {
    return [];
  }
}

export async function getBlogDetails(slug: string): Promise<BlogPostItem | null> {
  const slugClean = slug.replace(/^blog-/, "").replace(/\.html$/, "");
  const fullSlug = `blog-${slugClean}`;

  interface FullBlogRow extends RowDataPacket {
    id: number;
    slug: string;
    title: string;
    meta_title: string | null;
    meta_desc: string | null;
    focus_keyword: string | null;
    category: string | null;
    author: string | null;
    read_time: string | null;
    featured_image: string | null;
    featured_image_alt: string | null;
    content: string | null;
    schema_json: string | null;
    status: string;
    publish_date: Date | string;
  }

  const rows = await dbQuery<FullBlogRow[]>(
    "SELECT * FROM `blog_posts` WHERE `slug` = ? OR `slug` = ? LIMIT 1",
    [slugClean, fullSlug]
  );
  if (rows && rows[0]) {
    const r = rows[0];
    return {
      id: r.id,
      slug: fullSlug,
      title: r.title,
      meta_title: r.meta_title || `${r.title} | TourlyTransfer`,
      meta_desc: r.meta_desc || "",
      focus_keyword: r.focus_keyword || "",
      category: r.category || "Travel Guides",
      read_time: r.read_time || "5 min read",
      image: r.featured_image || "assets/hero.webp",
      image_alt: r.featured_image_alt || r.title,
      author: r.author || "TourlyTransfer Concierge",
      date:
        r.publish_date instanceof Date
          ? r.publish_date.toISOString().slice(0, 10)
          : String(r.publish_date).slice(0, 10),
      status: r.status || "PUBLISHED",
      content: r.content || "",
      schema_json: r.schema_json || "",
    };
  }
  return null;
}

export async function saveBlogArticle(input: BlogPostItem): Promise<{ ok: boolean; slug?: string; error?: string }> {
  const title = input.title.trim();
  let slugClean = (input.slug || title)
    .replace(/^blog-/, "")
    .replace(/\.html$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!title || !slugClean) {
    return { ok: false, error: "Article title and slug are required." };
  }

  const publishDate = input.date || new Date().toISOString().slice(0, 10);
  const status = ["PUBLISHED", "DRAFT"].includes((input.status || "").toUpperCase())
    ? input.status.toUpperCase()
    : "PUBLISHED";

  await dbExecute(
    `INSERT INTO \`blog_posts\` (
      \`slug\`, \`title\`, \`meta_title\`, \`meta_desc\`, \`focus_keyword\`,
      \`category\`, \`author\`, \`read_time\`, \`featured_image\`, \`featured_image_alt\`,
      \`content\`, \`schema_json\`, \`status\`, \`publish_date\`, \`created_at\`, \`updated_at\`
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    ON DUPLICATE KEY UPDATE
      \`title\` = VALUES(\`title\`),
      \`meta_title\` = VALUES(\`meta_title\`),
      \`meta_desc\` = VALUES(\`meta_desc\`),
      \`focus_keyword\` = VALUES(\`focus_keyword\`),
      \`category\` = VALUES(\`category\`),
      \`author\` = VALUES(\`author\`),
      \`read_time\` = VALUES(\`read_time\`),
      \`featured_image\` = VALUES(\`featured_image\`),
      \`featured_image_alt\` = VALUES(\`featured_image_alt\`),
      \`content\` = VALUES(\`content\`),
      \`schema_json\` = VALUES(\`schema_json\`),
      \`status\` = VALUES(\`status\`),
      \`publish_date\` = VALUES(\`publish_date\`),
      \`updated_at\` = NOW()`,
    [
      slugClean,
      title,
      input.meta_title || `${title} | TourlyTransfer`,
      input.meta_desc || "",
      input.focus_keyword || "",
      input.category || "Travel Guides",
      input.author || "TourlyTransfer Concierge",
      input.read_time || "5 min read",
      input.image || "assets/hero.webp",
      input.image_alt || title,
      input.content || "",
      input.schema_json || "",
      status,
      publishDate,
    ]
  );

  return { ok: true, slug: `blog-${slugClean}` };
}

export async function deleteBlogArticle(slug: string): Promise<boolean> {
  const slugClean = slug.replace(/^blog-/, "").replace(/\.html$/, "");
  await dbExecute("DELETE FROM `blog_posts` WHERE `slug` = ? OR `slug` = ?", [
    slugClean,
    `blog-${slugClean}`,
  ]);
  return true;
}

// ---------------- SEO ROUTES ----------------

export interface SeoRouteItem {
  path: string;
  name: string;
  title: string;
  desc: string;
  canonical: string;
  schema_json?: string;
}

export async function getSeoRoutes(): Promise<SeoRouteItem[]> {
  interface SeoRow extends RowDataPacket {
    path: string;
    name: string;
    title: string;
    description: string | null;
    canonical: string | null;
    schema_json: string | null;
  }
  const rows = await dbQuery<SeoRow[]>("SELECT * FROM `seo_routes` ORDER BY `id` ASC");
  if (rows && rows.length > 0) {
    return rows.map((r) => ({
      path: r.path,
      name: r.name,
      title: r.title,
      desc: r.description || "",
      canonical: r.canonical || "",
      schema_json: r.schema_json || "",
    }));
  }
  return readJsonCache<SeoRouteItem[]>("seo_routes.json", []);
}

export async function saveSeoRoute(item: SeoRouteItem): Promise<SeoRouteItem[]> {
  const schemaVal = item.schema_json ? item.schema_json.trim() : null;
  await dbExecute(
    `INSERT INTO \`seo_routes\` (\`path\`, \`name\`, \`title\`, \`description\`, \`canonical\`, \`schema_json\`, \`updated_at\`)
     VALUES (?, ?, ?, ?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE
       \`name\` = VALUES(\`name\`),
       \`title\` = VALUES(\`title\`),
       \`description\` = VALUES(\`description\`),
       \`canonical\` = VALUES(\`canonical\`),
       \`schema_json\` = VALUES(\`schema_json\`),
       \`updated_at\` = NOW()`,
    [item.path, item.name || item.path, item.title, item.desc, item.canonical, schemaVal]
  );

  const cached = readJsonCache<SeoRouteItem[]>("seo_routes.json", []);
  const target = cached.find((r) => r.path === item.path);
  if (target) {
    target.name = item.name || target.name;
    target.title = item.title;
    target.desc = item.desc;
    target.canonical = item.canonical;
    target.schema_json = schemaVal || "";
  } else {
    cached.push({
      path: item.path,
      name: item.name || item.path,
      title: item.title,
      desc: item.desc,
      canonical: item.canonical,
      schema_json: schemaVal || "",
    });
  }
  writeJsonCache("seo_routes.json", cached);
  return getSeoRoutes();
}

// ---------------- TRANSLATIONS ----------------

export const TRANSLATION_LANGUAGES: Record<
  string,
  { code: string; name: string; flag: string; dir: "ltr" | "rtl" }
> = {
  de: { code: "de", name: "German (Deutsch)", flag: "🇦🇹", dir: "ltr" },
  fr: { code: "fr", name: "French (Français)", flag: "🇫🇷", dir: "ltr" },
  it: { code: "it", name: "Italian (Italiano)", flag: "🇮🇹", dir: "ltr" },
  es: { code: "es", name: "Spanish (Español)", flag: "🇪🇸", dir: "ltr" },
  ar: { code: "ar", name: "Arabic (العربية)", flag: "🇦🇪", dir: "rtl" },
  zh: { code: "zh", name: "Chinese (简体中文)", flag: "🇨🇳", dir: "ltr" },
};

export async function getTranslationsData(): Promise<Record<string, Record<string, string>>> {
  interface TransRow extends RowDataPacket {
    lang_code: string;
    trans_key: string;
    trans_val: string;
  }
  const rows = await dbQuery<TransRow[]>(
    "SELECT `lang_code`, `trans_key`, `trans_val` FROM `translations`"
  );
  if (rows && rows.length > 0) {
    const dict: Record<string, Record<string, string>> = {};
    for (const r of rows) {
      if (!dict[r.lang_code]) dict[r.lang_code] = {};
      dict[r.lang_code][r.trans_key] = r.trans_val;
    }
    return dict;
  }
  return readJsonCache<Record<string, Record<string, string>>>("translations.json", {});
}

export async function saveTranslationLang(
  langCode: string,
  entries: Record<string, string>
): Promise<Record<string, Record<string, string>>> {
  for (const [key, val] of Object.entries(entries)) {
    await dbExecute(
      `INSERT INTO \`translations\` (\`lang_code\`, \`trans_key\`, \`trans_val\`, \`updated_at\`)
       VALUES (?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE \`trans_val\` = VALUES(\`trans_val\`), \`updated_at\` = NOW()`,
      [langCode, key, val]
    );
  }
  const all = await getTranslationsData();
  all[langCode] = { ...(all[langCode] || {}), ...entries };
  writeJsonCache("translations.json", all);
  return all;
}

// ---------------- CMS CONTENT (Next.js pages.json + fragments.json) ----------------

export interface CmsPageSummary {
  route: string;
  title: string;
  description: string;
}

export function listCmsPages(): CmsPageSummary[] {
  const pagesPath = path.join(process.cwd(), "content", "pages.json");
  const pages = JSON.parse(fs.readFileSync(pagesPath, "utf8")) as Record<
    string,
    { title: string; description: string }
  >;
  return Object.entries(pages)
    .filter(([r]) => !r.startsWith("/blog-"))
    .map(([route, p]) => ({ route, title: p.title, description: p.description }))
    .sort((a, b) => a.route.localeCompare(b.route));
}

export interface CmsTextNode {
  fragmentId: string;
  path: number[];
  tag: string;
  text: string;
}

interface JsonMarkupNode {
  tag: string;
  attrs: Record<string, string>;
  children: Array<string | JsonMarkupNode>;
}

export function getCmsPageFields(route: string): {
  meta: CmsPageSummary;
  fields: CmsTextNode[];
} | null {
  const pagesPath = path.join(process.cwd(), "content", "pages.json");
  const fragsPath = path.join(process.cwd(), "content", "fragments.json");
  const pages = JSON.parse(fs.readFileSync(pagesPath, "utf8")) as Record<
    string,
    { title: string; description: string; parts: Array<{ kind: string; fragment: string }> }
  >;
  const page = pages[route];
  if (!page) return null;

  const frags = JSON.parse(fs.readFileSync(fragsPath, "utf8")) as Record<string, JsonMarkupNode>;
  const fields: CmsTextNode[] = [];

  const mainPart = page.parts.find((p) => p.kind === "main") || page.parts[0];
  if (mainPart && frags[mainPart.fragment]) {
    const walk = (node: string | JsonMarkupNode, nodePath: number[], parentTag: string) => {
      if (typeof node === "string") {
        const trimmed = node.trim();
        if (trimmed && /[a-zA-Z0-9\u00C0-\u024F]/.test(trimmed)) {
          fields.push({
            fragmentId: mainPart.fragment,
            path: nodePath,
            tag: parentTag,
            text: node,
          });
        }
        return;
      }
      if (node && Array.isArray(node.children)) {
        node.children.forEach((child, idx) => walk(child, [...nodePath, idx], node.tag));
      }
    };
    walk(frags[mainPart.fragment], [], "main");
  }

  return {
    meta: { route, title: page.title, description: page.description },
    fields,
  };
}

export function updateCmsPage(
  route: string,
  title: string,
  description: string,
  updates: Array<{ fragmentId: string; path: number[]; text: string }>
): boolean {
  ensureDataDirs();
  const pagesPath = path.join(process.cwd(), "content", "pages.json");
  const fragsPath = path.join(process.cwd(), "content", "fragments.json");

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  fs.copyFileSync(pagesPath, path.join(BACKUPS_DIR, `pages.json.${stamp}.bak`));
  fs.copyFileSync(fragsPath, path.join(BACKUPS_DIR, `fragments.json.${stamp}.bak`));

  const pages = JSON.parse(fs.readFileSync(pagesPath, "utf8")) as Record<
    string,
    { title: string; description: string }
  >;
  if (!pages[route]) return false;
  pages[route].title = title;
  pages[route].description = description;
  fs.writeFileSync(pagesPath, JSON.stringify(pages), "utf8");

  if (updates.length > 0) {
    const frags = JSON.parse(fs.readFileSync(fragsPath, "utf8")) as Record<string, JsonMarkupNode>;
    for (const u of updates) {
      let cur: unknown = frags[u.fragmentId];
      for (let i = 0; i < u.path.length - 1; i++) {
        if (!cur || typeof cur !== "object") break;
        cur = (cur as JsonMarkupNode).children?.[u.path[i]];
      }
      const lastIdx = u.path[u.path.length - 1];
      if (
        cur &&
        typeof cur === "object" &&
        Array.isArray((cur as JsonMarkupNode).children) &&
        typeof (cur as JsonMarkupNode).children[lastIdx] === "string"
      ) {
        (cur as JsonMarkupNode).children[lastIdx] = u.text;
      }
    }
    fs.writeFileSync(fragsPath, JSON.stringify(frags), "utf8");
  }

  return true;
}

// ---------------- MEDIA LIBRARY ----------------

export interface MediaAssetItem {
  name: string;
  url: string;
  size: number;
  mtime: string;
}

export function listMediaAssets(): MediaAssetItem[] {
  const assetsDir = path.join(process.cwd(), "public", "assets");
  if (!fs.existsSync(assetsDir)) return [];
  const allowed = new Set([".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif", ".avif"]);
  return fs
    .readdirSync(assetsDir)
    .filter((f) => allowed.has(path.extname(f).toLowerCase()))
    .map((name) => {
      const st = fs.statSync(path.join(assetsDir, name));
      return {
        name,
        url: `/assets/${name}`,
        size: st.size,
        mtime: st.mtime.toISOString(),
      };
    })
    .sort((a, b) => b.mtime.localeCompare(a.mtime));
}

export function saveMediaAsset(originalName: string, buffer: Buffer): MediaAssetItem {
  const assetsDir = path.join(process.cwd(), "public", "assets");
  if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });
  const ext = path.extname(originalName).toLowerCase();
  const rawBase = path.basename(originalName, ext);
  const cleanBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || `media-${Date.now()}`;

  let filename = `${cleanBase}${ext}`;
  let targetPath = path.join(assetsDir, filename);
  if (fs.existsSync(targetPath)) {
    filename = `${cleanBase}-${Date.now()}${ext}`;
    targetPath = path.join(assetsDir, filename);
  }
  fs.writeFileSync(targetPath, buffer);
  const st = fs.statSync(targetPath);
  return {
    name: filename,
    url: `/assets/${filename}`,
    size: st.size,
    mtime: st.mtime.toISOString(),
  };
}

export function deleteMediaAsset(filename: string): boolean {
  ensureDataDirs();
  const safeName = path.basename(filename);
  const targetPath = path.join(process.cwd(), "public", "assets", safeName);
  if (!fs.existsSync(targetPath)) return false;
  fs.copyFileSync(targetPath, path.join(BACKUPS_DIR, "media", `${Date.now()}-${safeName}`));
  fs.unlinkSync(targetPath);
  return true;
}

// ---------------- SETTINGS TELEMETRY ----------------

export async function getPortalTelemetry() {
  ensureDataDirs();
  const dbRows = await dbQuery<RowDataPacket[]>("SELECT 1 AS ok");
  const backupCount = fs.existsSync(BACKUPS_DIR)
    ? fs.readdirSync(BACKUPS_DIR).filter((f) => f.endsWith(".bak")).length
    : 0;
  return {
    dbConfigured: isDbConfigured(),
    dbConnected: Boolean(dbRows),
    dbHost: process.env.DB_HOST || "Not configured",
    dbName: process.env.DB_NAME || "Local JSON fallback",
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    webhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    smtpConfigured: Boolean(process.env.SMTP_HOST),
    notifyEmail: process.env.BOOKING_NOTIFY_EMAIL || "booking@tourlytransfer.com",
    backupCount,
  };
}
