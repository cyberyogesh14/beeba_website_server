import { Router } from "express";

import { requireAuth } from "../auth.js";
import { COLLECTIONS } from "../collections.js";
import {
  serializeDocument,
  serializeDocuments,
  toObjectId,
} from "../db.js";

const STUDIO_TZ = "Australia/Sydney";

const validImageUrl = (value) =>
  !value ||
  value.startsWith("/site-assets/") ||
  /^https?:\/\/\S+$/i.test(value);

const resources = {
  bookings: {
    collection: COLLECTIONS.bookings,
    fields: [
      "name",
      "phone",
      "email",
      "service",
      "barber",
      "date",
      "time",
      "notes",
      "status",
      "source",
    ],
    search: ["name", "phone", "email", "service", "barber"],
    filters: ["status"],
    required: ["name", "phone", "service", "date", "time"],
    enums: {
      status: ["pending", "confirmed", "completed", "cancelled"],
    },
    validate(values) {
      if ("date" in values && !/^\d{4}-\d{2}-\d{2}$/.test(values.date)) {
        throw new Error("date is invalid.");
      }
      if ("time" in values && !/^([01]\d|2[0-3]):[0-5]\d$/.test(values.time)) {
        throw new Error("time is invalid.");
      }
      if ("email" in values && values.email && !/^\S+@\S+\.\S+$/.test(values.email)) {
        throw new Error("email is invalid.");
      }
    },
    defaults: {
      email: "",
      barber: "No Preference",
      notes: "",
      status: "pending",
      source: "website",
    },
    createdAt: true,
    sort: { date: -1, time: -1, _id: -1 },
  },
  enquiries: {
    collection: COLLECTIONS.enquiries,
    fields: ["name", "phone", "email", "service", "message", "status"],
    search: ["name", "phone", "email", "message"],
    filters: ["status"],
    required: ["name", "phone", "message"],
    enums: {
      status: ["new", "read", "replied", "archived"],
    },
    defaults: {
      email: "",
      service: "General Enquiry",
      status: "new",
    },
    createdAt: true,
    sort: { _id: -1 },
  },
  services: {
    collection: COLLECTIONS.services,
    fields: [
      "category",
      "name",
      "detail",
      "price",
      "duration",
      "sort_order",
      "active",
    ],
    search: ["name", "category", "detail"],
    filters: ["category", "active"],
    required: ["category", "name"],
    enums: {
      category: ["mens", "colour", "facial"],
    },
    numbers: ["sort_order", "active"],
    booleans: ["active"],
    ranges: { sort_order: [0, 100000] },
    defaults: {
      detail: "",
      price: "",
      duration: "",
      sort_order: 0,
      active: 1,
    },
    sort: { sort_order: 1, _id: 1 },
  },
  barbers: {
    collection: COLLECTIONS.barbers,
    fields: ["name", "role", "specialty", "sort_order", "active"],
    search: ["name", "role", "specialty"],
    filters: ["active"],
    required: ["name"],
    numbers: ["sort_order", "active"],
    booleans: ["active"],
    ranges: { sort_order: [0, 100000] },
    defaults: {
      role: "",
      specialty: "",
      sort_order: 0,
      active: 1,
    },
    sort: { sort_order: 1, _id: 1 },
  },
  gallery: {
    collection: COLLECTIONS.gallery,
    fields: ["title", "tag", "image_url", "sort_order", "active"],
    search: ["title", "tag"],
    filters: ["tag", "active"],
    required: ["title"],
    enums: {
      tag: ["Haircut", "Beard", "Style", "Colour", "Grooming", "Studio"],
    },
    validate(values) {
      if ("image_url" in values && !validImageUrl(values.image_url)) {
        throw new Error("image_url must be a valid http(s) or /site-assets/ URL.");
      }
    },
    numbers: ["sort_order", "active"],
    booleans: ["active"],
    ranges: { sort_order: [0, 100000] },
    defaults: {
      tag: "Studio",
      image_url: "",
      sort_order: 0,
      active: 1,
    },
    sort: { sort_order: 1, _id: 1 },
  },
  testimonials: {
    collection: COLLECTIONS.testimonials,
    fields: ["name", "role", "rating", "text", "approved", "sort_order"],
    search: ["name", "role", "text"],
    filters: ["approved"],
    required: ["name", "text"],
    numbers: ["rating", "approved", "sort_order"],
    booleans: ["approved"],
    ranges: { rating: [1, 5], sort_order: [0, 100000] },
    defaults: {
      role: "",
      rating: 5,
      approved: 1,
      sort_order: 0,
    },
    createdAt: true,
    sort: { sort_order: 1, _id: 1 },
  },
  subscribers: {
    collection: COLLECTIONS.subscribers,
    fields: ["email"],
    search: ["email"],
    required: ["email"],
    validate(values) {
      if ("email" in values) {
        values.email = values.email.toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(values.email)) {
          throw new Error("email is invalid.");
        }
      }
    },
    createdAt: true,
    sort: { _id: -1 },
  },
};

const asText = (value, max = 2000) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const pickFields = (body, options, partial = false) => {
  const values = {};

  for (const field of options.fields) {
    if (!(field in body)) continue;

    if (options.numbers?.includes(field)) {
      let number = Number(body[field]);
      if (!Number.isFinite(number)) number = 0;

      if (options.booleans?.includes(field)) number = number ? 1 : 0;

      const range = options.ranges?.[field];
      if (range) {
        number = Math.min(range[1], Math.max(range[0], Math.round(number)));
      }

      values[field] = number;
    } else {
      values[field] = asText(body[field], field === "text" ? 2000 : 500);
    }
  }

  for (const [field, allowed] of Object.entries(options.enums || {})) {
    if (field in values && !allowed.includes(values[field])) {
      throw new Error(`${field} is invalid.`);
    }
  }

  if (options.validate) options.validate(values, partial);

  if (!partial) {
    for (const field of options.required || []) {
      if (!values[field]) {
        throw new Error(`${field} is required.`);
      }
    }
  }

  return values;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const coerceFilter = (options, field, raw) => {
  if (options.booleans?.includes(field)) {
    const value = String(raw).trim().toLowerCase();
    if (["1", "true", "yes", "on"].includes(value)) return 1;
    if (["0", "false", "no", "off"].includes(value)) return 0;

    const number = Number(raw);
    return Number.isFinite(number) ? (number ? 1 : 0) : undefined;
  }

  if (options.numbers?.includes(field)) {
    const number = Number(raw);
    return Number.isFinite(number) ? number : undefined;
  }

  return String(raw);
};

const buildFilter = (query, options) => {
  const filter = {};
  const clauses = [];

  if (query.search) {
    const term = String(query.search).trim();

    if (term) {
      const pattern = { $regex: escapeRegex(term), $options: "i" };
      clauses.push({
        $or: options.search.map((field) => ({ [field]: pattern })),
      });
    }
  }

  for (const field of options.filters || []) {
    if (query[field] === undefined || query[field] === "") continue;

    const value = coerceFilter(options, field, query[field]);
    if (value !== undefined) clauses.push({ [field]: value });
  }

  if (clauses.length === 1) return clauses[0];
  if (clauses.length > 1) filter.$and = clauses;

  return filter;
};

const studioDateString = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO_TZ }).format(date);

const lastSevenSydneyDays = () => {
  const days = [];
  const now = Date.now();
  for (let offset = 6; offset >= 0; offset -= 1) {
    days.push(studioDateString(new Date(now - offset * 24 * 60 * 60 * 1000)));
  }
  return days;
};

export default function adminRoutes(db) {
  const router = Router();
  router.use(requireAuth);

  router.get("/dashboard", async (_req, res) => {
    const bookings = db.collection(COLLECTIONS.bookings);
    const enquiries = db.collection(COLLECTIONS.enquiries);
    const today = studioDateString();
    const weekDays = lastSevenSydneyDays();
    const lookbackStart = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);

    const [
      totalBookings,
      todayBookings,
      upcomingBookings,
      pendingBookings,
      newEnquiries,
      services,
      testimonials,
      statusRows,
      weeklyRows,
      recentBookings,
      upcoming,
      recentEnquiries,
    ] = await Promise.all([
      bookings.countDocuments(),
      bookings.countDocuments({ date: today }),
      bookings.countDocuments({
        date: { $gte: today },
        status: { $in: ["pending", "confirmed"] },
      }),
      bookings.countDocuments({ status: "pending" }),
      enquiries.countDocuments({ status: "new" }),
      db.collection(COLLECTIONS.services).countDocuments(),
      db.collection(COLLECTIONS.testimonials).countDocuments({ approved: 1 }),
      bookings
        .aggregate([
          { $group: { _id: "$status", total: { $sum: 1 } } },
          { $sort: { total: -1 } },
        ])
        .toArray(),
      bookings
        .aggregate([
          { $match: { created_at: { $gte: lookbackStart } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$created_at",
                  timezone: STUDIO_TZ,
                },
              },
              total: { $sum: 1 },
            },
          },
        ])
        .toArray(),
      bookings.find({}).sort({ _id: -1 }).limit(6).toArray(),
      bookings
        .find({
          date: { $gte: today },
          status: { $in: ["pending", "confirmed"] },
        })
        .sort({ date: 1, time: 1 })
        .limit(6)
        .toArray(),
      enquiries.find({}).sort({ _id: -1 }).limit(6).toArray(),
    ]);

    const weeklyMap = new Map(weeklyRows.map((row) => [row._id, row.total]));
    const weekly = weekDays.map((day) => ({
      day,
      total: weeklyMap.get(day) || 0,
    }));

    res.json({
      stats: {
        bookings: totalBookings,
        todayBookings,
        upcomingBookings,
        pendingBookings,
        newEnquiries,
        services,
        testimonials,
      },
      bookingsByStatus: statusRows.map((row) => ({
        status: row._id,
        total: row.total,
      })),
      weekly,
      recentBookings: serializeDocuments(recentBookings),
      upcoming: serializeDocuments(upcoming),
      recentEnquiries: serializeDocuments(recentEnquiries),
    });
  });

  for (const [name, options] of Object.entries(resources)) {
    const collection = db.collection(options.collection);
    const route = `/${name}`;

    router.get(route, async (req, res) => {
      const filter = buildFilter(req.query, options);
      const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 250);
      const offset = Math.max(Number(req.query.offset) || 0, 0);

      const [total, items] = await Promise.all([
        collection.countDocuments(filter),
        collection
          .find(filter)
          .sort(options.sort)
          .skip(offset)
          .limit(limit)
          .toArray(),
      ]);

      res.json({
        items: serializeDocuments(items),
        total,
        limit,
        offset,
      });
    });

    router.get(`${route}/:id`, async (req, res) => {
      const _id = toObjectId(req.params.id);
      if (!_id) return res.status(404).json({ error: "Not found." });

      const item = await collection.findOne({ _id });
      if (!item) return res.status(404).json({ error: "Not found." });

      return res.json(serializeDocument(item));
    });

    router.post(route, async (req, res) => {
      let values;
      try {
        values = pickFields(req.body || {}, options);
      } catch (error) {
        return res.status(400).json({ error: error.message });
      }

      const document = { ...(options.defaults || {}), ...values };
      if (options.createdAt) document.created_at = new Date();

      const result = await collection.insertOne(document);

      return res.status(201).json(
        serializeDocument({ _id: result.insertedId, ...document }),
      );
    });

    router.patch(`${route}/:id`, async (req, res) => {
      const _id = toObjectId(req.params.id);
      if (!_id) return res.status(404).json({ error: "Not found." });

      let values;
      try {
        values = pickFields(req.body || {}, options, true);
      } catch (error) {
        return res.status(400).json({ error: error.message });
      }

      if (Object.keys(values).length === 0) {
        return res.status(400).json({ error: "No fields to update." });
      }

      const updated = await collection.findOneAndUpdate(
        { _id },
        { $set: values },
        { returnDocument: "after" },
      );

      if (!updated) return res.status(404).json({ error: "Not found." });

      return res.json(serializeDocument(updated));
    });

    router.delete(`${route}/:id`, async (req, res) => {
      const _id = toObjectId(req.params.id);
      if (!_id) return res.status(404).json({ error: "Not found." });

      const result = await collection.deleteOne({ _id });
      if (!result.deletedCount) {
        return res.status(404).json({ error: "Not found." });
      }

      return res.json({ message: "Deleted." });
    });
  }

  router.get("/settings", async (_req, res) => {
    const rows = await db
      .collection(COLLECTIONS.settings)
      .find(
        { key: { $not: /^subscriber:/ } },
        { projection: { _id: 0, key: 1, value: 1 } },
      )
      .toArray();

    res.json(Object.fromEntries(rows.map((row) => [row.key, row.value])));
  });

  router.patch("/settings", async (req, res) => {
    const entries = Object.entries(req.body || {}).filter(
      ([key, value]) => !key.startsWith("subscriber:") && typeof value === "string",
    );

    if (entries.length) {
      await db.collection(COLLECTIONS.settings).bulkWrite(
        entries.map(([key, value]) => ({
          updateOne: {
            filter: { key },
            update: { $set: { value: value.slice(0, 2000) } },
            upsert: true,
          },
        })),
      );
    }

    res.json({ message: "Settings saved." });
  });

  return router;
}
