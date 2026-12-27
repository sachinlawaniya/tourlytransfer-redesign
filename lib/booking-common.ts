import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import type { RowDataPacket } from "mysql2/promise";
import { dbExecute, dbQuery, ensureDataDirs, LOGS_DIR, readJsonCache, writeJsonCache } from "./db";

export function cleanText(value: unknown, max = 200): string {
  return String(value ?? "").trim().slice(0, max);
}

export interface BookingEventPayload {
  type: string;
  session_id?: string;
  tab?: string;
  service?: string;
  vehicle?: string;
  pickup?: string;
  dropoff?: string;
  pickupExact?: string;
  dropoffExact?: string;
  name?: string;
  phone?: string;
  email?: string;
  date?: string;
  time?: string;
  price?: string | number;
  flight?: string;
  passengers?: number | string;
  luggage?: number | string;
  luggageNotes?: string;
  babySeat?: boolean;
  childSeatDetails?: string;
  childSeatCount?: number;
  tripType?: string;
  extraMinutes?: number;
  waterPreference?: string;
  promoCode?: string;
  source?: string;
  ip?: string;
  payment_status?: string;
  amount_total?: number | null;
  currency?: string;
  metadata?: Record<string, unknown>;
}

export async function sendMailMessage(opts: {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}): Promise<void> {
  if (!opts.to) return;
  const host = process.env.SMTP_HOST;
  if (!host) {
    // Email transport not configured in env; log silently without failing the booking
    return;
  }
  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || "TourlyTransfer Concierge <booking@tourlytransfer.com>",
      to: opts.to,
      replyTo: opts.replyTo,
      subject: opts.subject,
      text: opts.text,
    });
  } catch (err) {
    console.error("[TourlyTransfer Mail] Delivery warning:", err instanceof Error ? err.message : err);
  }
}

export async function bookingStoreEvent(event: BookingEventPayload): Promise<string> {
  ensureDataDirs();
  const recordWithTime = { ...event, recorded_at: new Date().toISOString() };
  const logPath = path.join(LOGS_DIR, "bookings.log");
  try {
    fs.appendFileSync(logPath, JSON.stringify(recordWithTime) + "\n", "utf8");
  } catch (err) {
    console.error("[Booking Log] Write error:", err);
  }

  const sessionId = event.session_id || "";
  const id =
    sessionId !== ""
      ? sessionId
      : "BK-" + crypto.createHash("md5").update(JSON.stringify(recordWithTime)).digest("hex").slice(0, 10);

  const meta = (event.metadata || {}) as Record<string, string>;
  const priceNum = Number(event.price ?? meta.price ?? event.amount_total ?? 0) || 0;
  const service =
    event.service ||
    meta.service ||
    ((event.tab || meta.tab) === "airport" ? "Airport Transfer" : "City-to-City");
  const status = sessionId !== "" ? (event.payment_status === "paid" ? "PAID" : "PENDING") : "NEW";

  await dbExecute(
    `INSERT INTO \`bookings\` (
      \`id\`, \`session_id\`, \`name\`, \`email\`, \`phone\`, \`service\`, \`tab\`, \`vehicle\`,
      \`pickup\`, \`dropoff\`, \`date\`, \`time\`, \`price\`, \`flight\`, \`passengers\`,
      \`luggage\`, \`luggage_notes\`, \`baby_seat\`, \`child_seat_details\`, \`status\`,
      \`source\`, \`raw_json\`, \`recorded_at\`
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    ON DUPLICATE KEY UPDATE
      \`price\` = VALUES(\`price\`),
      \`status\` = VALUES(\`status\`)`,
    [
      id,
      sessionId,
      event.name || meta.name || "Guest Passenger",
      event.email || meta.email || null,
      event.phone || meta.phone || null,
      service,
      event.tab || meta.tab || null,
      event.vehicle || meta.vehicle || "Mercedes-Benz E-Class",
      event.pickupExact || event.pickup || meta.pickupExact || meta.pickup || "Vienna",
      event.dropoffExact || event.dropoff || meta.dropoffExact || meta.dropoff || "Destination",
      event.date || meta.date || null,
      event.time || meta.time || null,
      priceNum,
      event.flight || meta.flight || null,
      String(event.passengers ?? meta.passengers ?? "1-2"),
      String(event.luggage ?? meta.luggage ?? "1-2"),
      event.luggageNotes || meta.luggageNotes || null,
      event.babySeat || meta.babySeat === "yes" ? 1 : 0,
      event.childSeatDetails || meta.childSeatDetails || null,
      status,
      event.source || null,
      JSON.stringify(recordWithTime),
    ]
  );

  return id;
}

export async function bookingSendNotification(event: BookingEventPayload): Promise<void> {
  const to = process.env.BOOKING_NOTIFY_EMAIL || "booking@tourlytransfer.com";
  if (!to) return;
  await sendMailMessage({
    to,
    subject: `[TourlyTransfer] ${event.type || "booking_event"}`,
    text: `A booking event was recorded.\n\n${JSON.stringify(event, null, 2)}`,
    replyTo: event.email || undefined,
  });
}

export function bookingConfirmationAlreadySent(sessionId: string): boolean {
  const filePath = path.join(LOGS_DIR, "notified-sessions.log");
  if (!fs.existsSync(filePath)) return false;
  const ids = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  return ids.includes(sessionId);
}

export async function bookingMarkConfirmationSent(sessionId: string): Promise<void> {
  ensureDataDirs();
  if (!sessionId) return;
  const filePath = path.join(LOGS_DIR, "notified-sessions.log");
  try {
    fs.appendFileSync(filePath, sessionId + "\n", "utf8");
  } catch {
    // ignore log failure
  }
  await dbExecute(
    "UPDATE `bookings` SET `status` = 'PAID', `updated_at` = NOW() WHERE `session_id` = ? OR `id` = ?",
    [sessionId, sessionId]
  );
}

export async function bookingSendConfirmationEmails(
  details: Record<string, unknown>,
  sessionId: string
): Promise<void> {
  if (sessionId && bookingConfirmationAlreadySent(sessionId)) return;

  const businessTo = process.env.BOOKING_NOTIFY_EMAIL || "booking@tourlytransfer.com";
  const customerTo = String(details.email ?? "");
  const journey = `${String(details.pickup ?? "")} → ${String(details.dropoff ?? "")}`;
  const when = `${String(details.date ?? "")} ${String(details.time ?? "")}`.trim();

  const summary = [
    `Service: ${String(details.service ?? "")}`,
    `Vehicle: ${String(details.vehicle ?? "")}`,
    details.name ? `Lead Passenger: ${String(details.name)}` : "",
    details.phone ? `Phone: ${String(details.phone)}` : "",
    `Journey: ${journey}`,
    details.pickupExact ? `Exact Pickup Address: ${String(details.pickupExact)}` : "",
    details.dropoffExact ? `Exact Drop-off Address: ${String(details.dropoffExact)}` : "",
    `Date/time: ${when}`,
    `Price: €${String(details.price ?? "")}`,
    details.flight ? `Flight: ${String(details.flight)}` : "",
    details.passengers ? `Passengers: ${String(details.passengers)}` : "",
    details.luggage !== undefined && details.luggage !== "" ? `Luggage: ${String(details.luggage)}` : "",
    details.luggageNotes ? `Luggage Details: ${String(details.luggageNotes)}` : "",
    details.babySeat && details.babySeat !== "no"
      ? `Baby/Child Seat: Requested${details.childSeatDetails ? ` (${String(details.childSeatDetails)})` : ""}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (customerTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerTo)) {
    await sendMailMessage({
      to: customerTo,
      subject: "Your TourlyTransfer booking is confirmed",
      text:
        "Thank you — your payment was received and your booking is confirmed.\n\n" +
        summary +
        "\n\nA member of our team will be in touch if anything needs confirming before pickup.\n\nTourlyTransfer\nbooking@tourlytransfer.com\n+43 676 6663733",
    });
  }

  if (businessTo) {
    await sendMailMessage({
      to: businessTo,
      subject: "[TourlyTransfer] New paid booking",
      text: `A new booking was paid and confirmed.\n\n${summary}\nCustomer email: ${customerTo}\nStripe session: ${sessionId}\n`,
    });
  }

  if (sessionId) {
    await bookingMarkConfirmationSent(sessionId);
  }
}

export interface EnquiryRecord {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  route: string;
  date: string;
  time: string;
  pax: number;
  vehicle: string;
  status: string;
  quote_amount: number;
  notes: string;
  created_at: string;
}

const VEHICLE_FRIENDLY_MAP: Record<string, string> = {
  sedan_business: "Mercedes-Benz E-Class (Executive Sedan)",
  sedan_first: "Mercedes-Benz S-Class (First Class Sedan)",
  van_business: "Mercedes-Benz V-Class (VIP Van 7 Pax)",
  mercedes_e: "Mercedes-Benz E-Class",
  mercedes_s: "Mercedes-Benz S-Class",
  mercedes_v: "Mercedes-Benz V-Class",
};

export async function createEnquiryRecord(input: Record<string, unknown>) {
  const name = cleanText(input.name ?? input.contact ?? "", 120);
  const email = cleanText(input.email ?? "", 150);
  const phone = cleanText(input.phone ?? "", 60);
  let service = cleanText(input.service ?? "General Concierge Enquiry", 100);
  let route = cleanText(input.route ?? "", 500);
  const date = cleanText(input.date ?? "", 30) || "To be confirmed";
  const time = cleanText(input.time ?? "", 20) || "To be confirmed";
  const rawVehicle = cleanText(input.vehicle ?? "Mercedes-Benz E-Class", 100);
  const vehicle = VEHICLE_FRIENDLY_MAP[rawVehicle] || rawVehicle;
  const pax = Math.max(1, Math.min(500, Number(input.pax ?? input.guests ?? 1) || 1));
  const quoteRequired = Boolean(input.quote_required);
  const price = quoteRequired ? 0 : Number(input.price ?? input.quote_amount ?? 0) || 0;
  let notes = cleanText(input.notes ?? input.message ?? "", 1000);
  const tab = cleanText(input.tab ?? "hourly", 40);
  const venue = cleanText(input.venue ?? "", 200);
  const pickupArea = cleanText(input.pickup ?? "", 200);
  const dropoffArea = cleanText(input.dropoff ?? "", 200);
  const flightNumber = cleanText(input.flight ?? "", 60);
  const hoursNeeded = cleanText(input.hours ?? "", 60);
  const guestListFile = cleanText(input.guestList ?? "", 200);

  if (venue || pickupArea || dropoffArea || flightNumber || hoursNeeded || guestListFile) {
    if (!route && (pickupArea || dropoffArea || venue)) {
      route = [pickupArea, dropoffArea || venue].filter(Boolean).join(" ➔ ");
    }
    notes = [
      venue ? `Venue: ${venue}` : "",
      pickupArea ? `Pickup Address: ${pickupArea}` : "",
      dropoffArea ? `Destination Address: ${dropoffArea}` : "",
      flightNumber ? `Flight Number: ${flightNumber}` : "",
      hoursNeeded ? `Hours Needed: ${hoursNeeded}` : "",
      guestListFile ? `Guest List File: ${guestListFile}` : "",
      notes,
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (input.company) {
    const company = cleanText(input.company, 140);
    const spend = cleanText(input.spend ?? "", 80);
    if (!input.service) service = "Corporate Business Account Application";
    route = route || `Corporate Account: ${company}`;
    notes = [
      `Company: ${company}`,
      `Contact Person: ${name}`,
      spend ? `Estimated Monthly Spend: ${spend}` : "",
      notes,
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (quoteRequired) {
    notes = `${notes}\nManual quote required: route or vehicle is not eligible for instant pricing.`.trim();
    if (!service) service = "Custom Route Quote Request";
  }

  if (!name || (!email && !phone)) {
    return {
      ok: false,
      status: 400,
      error: "Please provide your name and at least an email address or phone number.",
    };
  }

  if (!route) {
    const message = cleanText(input.message ?? "", 1000);
    if (message) {
      route = message;
    } else {
      const pickup = cleanText(input.pickup ?? "Vienna City Center", 200);
      const dropoff = cleanText(input.dropoff ?? "Panoramic Sightseeing", 200);
      const hours = cleanText(input.hours ?? "4", 20);
      if (tab === "hourly") {
        route = `Pickup: ${pickup} ➔ Sights: ${dropoff} (${hours}h Tour)`;
      } else if (tab === "airport") {
        route = `Airport Transfer: ${pickup} ➔ ${dropoff}`;
      } else {
        route = `Intercity Transfer: ${pickup} ➔ ${dropoff}`;
      }
    }
  }

  const enquiries = readJsonCache<EnquiryRecord[]>("enquiries.json", []);
  let maxNum = 0;
  let maxRef = 900;

  const trackSeq = (idVal: string, refVal: string) => {
    const m1 = /ENQ-\d+-(\d+)/i.exec(idVal || "");
    if (m1) maxNum = Math.max(maxNum, Number(m1[1]));
    const m2 = /#TT-ENQ-(\d+)/i.exec(refVal || "");
    if (m2) maxRef = Math.max(maxRef, Number(m2[1]));
  };

  for (const item of enquiries) {
    trackSeq(item.id, item.reference);
  }

  interface SeqRow extends RowDataPacket {
    id: string;
    reference: string;
  }
  const dbRows = await dbQuery<SeqRow[]>("SELECT `id`, `reference` FROM `enquiries`");
  if (dbRows) {
    for (const r of dbRows) {
      trackSeq(r.id, r.reference);
    }
  }

  const nextNum = Math.max(maxNum + 1, enquiries.length + 1);
  const nextRef = maxRef + 1;
  const year = new Date().getFullYear();
  const enqId = `ENQ-${year}-${String(nextNum).padStart(3, "0")}`;
  const refCode = `#TT-ENQ-${nextRef}`;
  const createdAt = new Date().toISOString().slice(0, 19).replace("T", " ");

  const newRecord: EnquiryRecord = {
    id: enqId,
    reference: refCode,
    name,
    email,
    phone,
    service,
    route,
    date,
    time,
    pax,
    vehicle,
    status: "NEW",
    quote_amount: price,
    notes,
    created_at: createdAt,
  };

  await dbExecute(
    `CREATE TABLE IF NOT EXISTS \`enquiries\` (
      \`id\` VARCHAR(64) PRIMARY KEY,
      \`reference\` VARCHAR(32) NOT NULL,
      \`name\` VARCHAR(150) NOT NULL,
      \`email\` VARCHAR(150) NOT NULL,
      \`phone\` VARCHAR(60) NOT NULL,
      \`service\` VARCHAR(100) NOT NULL,
      \`route\` TEXT NOT NULL,
      \`date\` VARCHAR(30) NOT NULL,
      \`time\` VARCHAR(20) NOT NULL,
      \`pax\` INT DEFAULT 1,
      \`vehicle\` VARCHAR(100) NOT NULL,
      \`status\` VARCHAR(30) DEFAULT 'NEW',
      \`quote_amount\` DECIMAL(10,2) DEFAULT 0.00,
      \`notes\` TEXT NULL,
      \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
      \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await dbExecute(
    `INSERT INTO \`enquiries\` (
      \`id\`, \`reference\`, \`name\`, \`email\`, \`phone\`, \`service\`, \`route\`,
      \`date\`, \`time\`, \`pax\`, \`vehicle\`, \`status\`, \`quote_amount\`, \`notes\`, \`created_at\`
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW', ?, ?, ?)`,
    [enqId, refCode, name, email, phone, service, route, date, time, pax, vehicle, price, notes, createdAt]
  );

  enquiries.unshift(newRecord);
  writeJsonCache("enquiries.json", enquiries);

  ensureDataDirs();
  try {
    fs.appendFileSync(path.join(LOGS_DIR, "enquiries.log"), JSON.stringify(newRecord) + "\n", "utf8");
  } catch {
    // ignore log failure
  }

  const notifyEmail = process.env.BOOKING_NOTIFY_EMAIL || "booking@tourlytransfer.com";
  await sendMailMessage({
    to: notifyEmail,
    replyTo: email || undefined,
    subject: `[TourlyTransfer Enquiry] ${refCode} - ${name} (${service})`,
    text:
      `New Enquiry Received\n====================\n\n` +
      `Reference:      ${refCode}\n` +
      `Client Name:    ${name}\n` +
      `Email:          ${email}\n` +
      `Phone:          ${phone}\n` +
      `Service:        ${service}\n` +
      `Vehicle:        ${vehicle}\n` +
      `Route / Sights: ${route}\n` +
      `Date:           ${date}\n` +
      `Time:           ${time}\n` +
      `Passengers:     ${pax} Guests\n` +
      (quoteRequired ? "Quote Status:   Pending manual pricing\n" : `Est. Quote:     €${price.toFixed(2)}\n`) +
      `Special Notes:  ${notes}\n` +
      `Submitted At:   ${createdAt}\n`,
  });

  const waText = `Hello TourlyTransfer, I just submitted enquiry ${refCode} for ${service} on ${date} at ${time} (${vehicle}). Could you confirm availability and fixed pricing?`;
  const waUrl = `https://wa.me/436766663733?text=${encodeURIComponent(waText)}`;

  return {
    ok: true,
    success: true,
    status: 200,
    id: enqId,
    reference: refCode,
    name,
    service,
    vehicle,
    quote_amount: price,
    quote_required: quoteRequired,
    date,
    time,
    whatsapp_url: waUrl,
    message: `Your enquiry (${refCode}) has been received. Our concierge will contact you shortly.`,
  };
}
