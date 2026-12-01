import { Router } from "express";
import { all, get, run } from "../db.js";
import { sendStudioEmail } from "../mailer.js";

const recentSubmissions = new Map();

const rateLimited = (req, res) => {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const entry = recentSubmissions.get(ip) || { count: 0, first: now };

  if (now - entry.first > 60 * 60 * 1000) {
    entry.count = 0;
    entry.first = now;
  }

  entry.count += 1;
  recentSubmissions.set(ip, entry);

  if (entry.count > 15) {
    res
      .status(429)
      .json({ error: "Too many requests. Please try again later." });
    return true;
  }

  return false;
};

const text = (value, max = 500) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const validDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

const validTime = (value) =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

const localDateString = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const publicSettingKeys = new Set([
  "name",
  "fullName",
  "tagline",
  "about",
  "phone",
  "email",
  "address",
  "hours",
  "hoursDetail",
  "whatsapp",
  "instagram",
  "mapsUrl",
]);

export default function publicRoutes(db) {
  const router = Router();

  const studioEmail = () =>
    get(db, "SELECT value FROM settings WHERE key = 'email'")?.value || "";

  router.get("/site", (_req, res) => {
    const settingsRows = all(db, "SELECT key, value FROM settings");
    const settings = Object.fromEntries(
      settingsRows
        .filter((row) => publicSettingKeys.has(row.key))
        .map((row) => [row.key, row.value]),
    );

    res.json({
      settings,
      services: all(
        db,
        "SELECT id, category, name, detail, price, duration, sort_order FROM services WHERE active = 1 ORDER BY sort_order, id",
      ),
      barbers: all(
        db,
        "SELECT id, name, role, specialty, sort_order FROM barbers WHERE active = 1 ORDER BY sort_order, id",
      ),
      gallery: all(
        db,
        "SELECT id, title, tag, image_url, sort_order FROM gallery WHERE active = 1 ORDER BY sort_order, id",
      ),
      testimonials: all(
        db,
        "SELECT id, name, role, rating, text, sort_order FROM testimonials WHERE approved = 1 ORDER BY sort_order, id",
      ),
    });
  });

  router.post("/bookings", (req, res) => {
    if (rateLimited(req, res)) return;

    const body = req.body || {};
    const payload = {
      name: text(body.name, 120),
      phone: text(body.phone, 30),
      service: text(body.service, 150),
      barber: text(body.barber, 80) || "No Preference",
      date: text(body.date, 10),
      time: text(body.time, 5),
      notes: text(body.notes, 500),
    };

    if (
      payload.name.length < 2 ||
      payload.phone.length < 8 ||
      !payload.service ||
      !validDate(payload.date) ||
      !validTime(payload.time) ||
      payload.date < localDateString()
    ) {
      return res.status(400).json({ error: "Please check your booking details." });
    }

    const { lastInsertRowid } = run(
      db,
      `INSERT INTO bookings (name, phone, service, barber, date, time, notes, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.name,
        payload.phone,
        payload.service,
        payload.barber,
        payload.date,
        payload.time,
        payload.notes,
        "website",
      ],
    );

    void sendStudioEmail({
      to: studioEmail() || undefined,
      subject: `New booking request — ${payload.name}`,
      text: [
        `Name: ${payload.name}`,
        `Phone: ${payload.phone}`,
        `Service: ${payload.service}`,
        `Barber: ${payload.barber}`,
        `Date: ${payload.date}`,
        `Time: ${payload.time}`,
        `Notes: ${payload.notes || "-"}`,
      ].join("\n"),
    });

    return res.status(201).json({
      id: lastInsertRowid,
      message: "Booking request received.",
    });
  });

  router.post("/enquiries", (req, res) => {
    if (rateLimited(req, res)) return;

    const body = req.body || {};
    const payload = {
      name: text(body.name, 120),
      phone: text(body.phone, 30),
      email: text(body.email, 150),
      service: text(body.service, 150) || "General Enquiry",
      message: text(body.message, 1000),
    };

    if (
      payload.name.length < 2 ||
      payload.phone.length < 8 ||
      payload.message.length < 5
    ) {
      return res.status(400).json({ error: "Please check your message details." });
    }

    const { lastInsertRowid } = run(
      db,
      `INSERT INTO enquiries (name, phone, email, service, message)
       VALUES (?, ?, ?, ?, ?)`,
      [
        payload.name,
        payload.phone,
        payload.email,
        payload.service,
        payload.message,
      ],
    );

    void sendStudioEmail({
      to: studioEmail() || undefined,
      subject: `New enquiry — ${payload.name}`,
      text: [
        `Name: ${payload.name}`,
        `Phone: ${payload.phone}`,
        `Email: ${payload.email || "-"}`,
        `Service: ${payload.service}`,
        "",
        payload.message,
      ].join("\n"),
    });

    return res.status(201).json({
      id: lastInsertRowid,
      message: "Enquiry received.",
    });
  });

  router.post("/newsletter", (req, res) => {
    if (rateLimited(req, res)) return;

    const email = text(req.body?.email, 150);
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address." });
    }

    run(
      db,
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      [`subscriber:${email.toLowerCase()}`, new Date().toISOString()],
    );

    return res.status(201).json({ message: "Subscribed." });
  });

  router.get("/health", (_req, res) => {
    const row = get(db, "SELECT COUNT(*) AS total FROM bookings");
    res.json({ ok: true, bookings: row.total });
  });

  return router;
}
