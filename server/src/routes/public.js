import { Router } from "express";

import { COLLECTIONS } from "../collections.js";
import { serializeDocument } from "../db.js";
import { sendStudioEmail } from "../mailer.js";

const RATE_WINDOW_MS = 60 * 60 * 1000;
const recentSubmissions = new Map();

const pruneSubmissions = (now) => {
  for (const [key, entry] of recentSubmissions) {
    if (now - entry.first > RATE_WINDOW_MS) {
      recentSubmissions.delete(key);
    }
  }
};

const rateLimited = (req, res) => {
  const now = Date.now();
  if (recentSubmissions.size > 500) pruneSubmissions(now);

  const ip = req.ip || "unknown";
  const entry = recentSubmissions.get(ip) || { count: 0, first: now };

  if (now - entry.first > RATE_WINDOW_MS) {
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

const validTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

const validEmail = (value) => /^\S+@\S+\.\S+$/.test(value);

const STUDIO_TZ = "Australia/Sydney";

const studioDateString = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO_TZ }).format(date);

const studioTimeString = (date = new Date()) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: STUDIO_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);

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
  "facebook",
  "youtube",
  "mapsUrl",
]);

export default function publicRoutes(db) {
  const router = Router();

  const settingsCollection = db.collection(COLLECTIONS.settings);
  const bookingsCollection = db.collection(COLLECTIONS.bookings);
  const enquiriesCollection = db.collection(COLLECTIONS.enquiries);
  const subscribersCollection = db.collection(COLLECTIONS.subscribers);

  const studioEmail = async () => {
    const setting = await settingsCollection.findOne(
      { key: "email" },
      { projection: { _id: 0, value: 1 } },
    );

    return setting?.value || "";
  };

  const notify = (payload) => {
    void (async () => {
      try {
        const to = await studioEmail();
        await sendStudioEmail({ ...payload, to: to || undefined });
      } catch (error) {
        console.error("Email notification failed:", error.message);
      }
    })();
  };

  router.get("/site", async (_req, res) => {
    const [settingsRows, services, barbers, gallery, testimonials] =
      await Promise.all([
        settingsCollection
          .find(
            { key: { $in: [...publicSettingKeys] } },
            { projection: { _id: 0, key: 1, value: 1 } },
          )
          .toArray(),
        db
          .collection(COLLECTIONS.services)
          .find(
            { active: 1 },
            {
              projection: {
                category: 1,
                name: 1,
                detail: 1,
                price: 1,
                duration: 1,
                sort_order: 1,
              },
            },
          )
          .sort({ sort_order: 1, _id: 1 })
          .toArray(),
        db
          .collection(COLLECTIONS.barbers)
          .find(
            { active: 1 },
            {
              projection: {
                name: 1,
                role: 1,
                specialty: 1,
                sort_order: 1,
              },
            },
          )
          .sort({ sort_order: 1, _id: 1 })
          .toArray(),
        db
          .collection(COLLECTIONS.gallery)
          .find(
            { active: 1 },
            {
              projection: {
                title: 1,
                tag: 1,
                image_url: 1,
                sort_order: 1,
              },
            },
          )
          .sort({ sort_order: 1, _id: 1 })
          .toArray(),
        db
          .collection(COLLECTIONS.testimonials)
          .find(
            { approved: 1 },
            {
              projection: {
                name: 1,
                role: 1,
                rating: 1,
                text: 1,
                sort_order: 1,
              },
            },
          )
          .sort({ sort_order: 1, _id: 1 })
          .toArray(),
      ]);

    const settings = Object.fromEntries(
      settingsRows.map((row) => [row.key, row.value]),
    );

    res.json({
      settings,
      services: services.map((item) => serializeDocument(item)),
      barbers: barbers.map((item) => serializeDocument(item)),
      gallery: gallery.map((item) => serializeDocument(item)),
      testimonials: testimonials.map((item) => serializeDocument(item)),
    });
  });

  router.post("/bookings", async (req, res) => {
    if (rateLimited(req, res)) return;

    const body = req.body || {};
    const payload = {
      name: text(body.name, 120),
      phone: text(body.phone, 30),
      email: text(body.email, 150),
      service: text(body.service, 150),
      barber: text(body.barber, 80) || "No Preference",
      date: text(body.date, 10),
      time: text(body.time, 5),
      notes: text(body.notes, 500),
    };

    const today = studioDateString();
    const nowTime = studioTimeString();

    if (
      payload.name.length < 2 ||
      payload.phone.length < 8 ||
      (payload.email && !validEmail(payload.email)) ||
      !payload.service ||
      !validDate(payload.date) ||
      !validTime(payload.time) ||
      payload.date < today ||
      (payload.date === today && payload.time <= nowTime)
    ) {
      return res.status(400).json({ error: "Please check your booking details." });
    }

    const document = {
      ...payload,
      status: "pending",
      source: "website",
      created_at: new Date(),
    };

    const result = await bookingsCollection.insertOne(document);

    notify({
      subject: `New booking request — ${payload.name}`,
      text: [
        `Name: ${payload.name}`,
        `Phone: ${payload.phone}`,
        ...(payload.email ? [`Email: ${payload.email}`] : []),
        `Service: ${payload.service}`,
        `Barber: ${payload.barber}`,
        `Date: ${payload.date}`,
        `Time: ${payload.time}`,
        `Notes: ${payload.notes || "-"}`,
      ].join("\n"),
    });

    return res.status(201).json({
      id: String(result.insertedId),
      message: "Booking request received.",
    });
  });

  router.post("/enquiries", async (req, res) => {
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
      (payload.email && !validEmail(payload.email)) ||
      payload.message.length < 5
    ) {
      return res.status(400).json({ error: "Please check your message details." });
    }

    const document = {
      ...payload,
      status: "new",
      created_at: new Date(),
    };

    const result = await enquiriesCollection.insertOne(document);

    notify({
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
      id: String(result.insertedId),
      message: "Enquiry received.",
    });
  });

  router.post("/newsletter", async (req, res) => {
    if (rateLimited(req, res)) return;

    const email = text(req.body?.email, 150).toLowerCase();
    if (!validEmail(email)) {
      return res.status(400).json({ error: "Enter a valid email address." });
    }

    await subscribersCollection.updateOne(
      { email },
      { $setOnInsert: { email, created_at: new Date() } },
      { upsert: true },
    );

    return res.status(201).json({ message: "Subscribed." });
  });

  router.get("/health", async (_req, res) => {
    const bookings = await bookingsCollection.countDocuments();
    res.json({ ok: true, bookings });
  });

  return router;
}
