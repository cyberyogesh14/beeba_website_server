import { Router } from "express";
import { all, get, run } from "../db.js";
import { requireAuth } from "../auth.js";

const resources = {
  bookings: {
    table: "bookings",
    fields: [
      "name",
      "phone",
      "service",
      "barber",
      "date",
      "time",
      "notes",
      "status",
      "source",
    ],
    search: ["name", "phone", "service", "barber"],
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
    },
    order: "date DESC, time DESC, id DESC",
  },
  enquiries: {
    table: "enquiries",
    fields: ["name", "phone", "email", "service", "message", "status"],
    search: ["name", "phone", "email", "message"],
    filters: ["status"],
    required: ["name", "phone", "message"],
    enums: {
      status: ["new", "read", "replied", "archived"],
    },
    order: "id DESC",
  },
  services: {
    table: "services",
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
    numbers: ["sort_order", "active"],
    booleans: ["active"],
    ranges: { sort_order: [0, 100000] },
    order: "sort_order, id",
  },
  barbers: {
    table: "barbers",
    fields: ["name", "role", "specialty", "sort_order", "active"],
    search: ["name", "role", "specialty"],
    filters: ["active"],
    required: ["name"],
    numbers: ["sort_order", "active"],
    booleans: ["active"],
    ranges: { sort_order: [0, 100000] },
    order: "sort_order, id",
  },
  gallery: {
    table: "gallery",
    fields: ["title", "tag", "image_url", "sort_order", "active"],
    search: ["title", "tag"],
    filters: ["tag", "active"],
    required: ["title"],
    numbers: ["sort_order", "active"],
    booleans: ["active"],
    ranges: { sort_order: [0, 100000] },
    order: "sort_order, id",
  },
  testimonials: {
    table: "testimonials",
    fields: ["name", "role", "rating", "text", "approved", "sort_order"],
    search: ["name", "role", "text"],
    filters: ["approved"],
    required: ["name", "text"],
    numbers: ["rating", "approved", "sort_order"],
    booleans: ["approved"],
    ranges: { rating: [1, 5], sort_order: [0, 100000] },
    order: "sort_order, id",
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

export default function adminRoutes(db) {
  const router = Router();
  router.use(requireAuth);

  router.get("/dashboard", (_req, res) => {
    const count = (sql, params = []) =>
      Number(get(db, sql, params)?.total ?? 0);

    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const statusRows = all(
      db,
      "SELECT status, COUNT(*) AS total FROM bookings GROUP BY status ORDER BY total DESC",
    );

    const weekly = all(
      db,
      `SELECT date(created_at) AS day, COUNT(*) AS total
       FROM bookings
       WHERE created_at >= date('now', '-6 days')
       GROUP BY day
       ORDER BY day`,
    ).map((row) => ({ day: row.day, total: Number(row.total) }));

    res.json({
      stats: {
        bookings: count("SELECT COUNT(*) AS total FROM bookings"),
        todayBookings: count(
          "SELECT COUNT(*) AS total FROM bookings WHERE date = ?",
          [today],
        ),
        upcomingBookings: count(
          "SELECT COUNT(*) AS total FROM bookings WHERE date >= ? AND status IN ('pending', 'confirmed')",
          [today],
        ),
        pendingBookings: count(
          "SELECT COUNT(*) AS total FROM bookings WHERE status = 'pending'",
        ),
        newEnquiries: count(
          "SELECT COUNT(*) AS total FROM enquiries WHERE status = 'new'",
        ),
        services: count("SELECT COUNT(*) AS total FROM services"),
        testimonials: count(
          "SELECT COUNT(*) AS total FROM testimonials WHERE approved = 1",
        ),
      },
      bookingsByStatus: statusRows.map((row) => ({
        status: row.status,
        total: Number(row.total),
      })),
      weekly,
      recentBookings: all(
        db,
        "SELECT * FROM bookings ORDER BY id DESC LIMIT 6",
      ),
      upcoming: all(
        db,
        `SELECT * FROM bookings
         WHERE date >= ? AND status IN ('pending', 'confirmed')
         ORDER BY date, time LIMIT 6`,
        [today],
      ),
      recentEnquiries: all(
        db,
        "SELECT * FROM enquiries ORDER BY id DESC LIMIT 6",
      ),
    });
  });

  for (const [name, options] of Object.entries(resources)) {
    router.get(`/${name}`, (req, res) => {
      const clauses = [];
      const params = [];

      if (req.query.search) {
        const term = `%${String(req.query.search).trim()}%`;
        clauses.push(`(${options.search.map((field) => `${field} LIKE ?`).join(" OR ")})`);
        options.search.forEach(() => params.push(term));
      }

      for (const filter of options.filters || []) {
        if (req.query[filter] !== undefined && req.query[filter] !== "") {
          clauses.push(`${filter} = ?`);
          params.push(req.query[filter]);
        }
      }

      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const limit = Math.min(Number(req.query.limit) || 50, 250);
      const offset = Math.max(Number(req.query.offset) || 0, 0);

      const total = get(
        db,
        `SELECT COUNT(*) AS total FROM ${options.table} ${where}`,
        params,
      ).total;
      const items = all(
        db,
        `SELECT * FROM ${options.table} ${where} ORDER BY ${options.order} LIMIT ? OFFSET ?`,
        [...params, limit, offset],
      );

      res.json({ items, total: Number(total), limit, offset });
    });

    router.get(`/${name}/:id`, (req, res) => {
      const item = get(
        db,
        `SELECT * FROM ${options.table} WHERE id = ?`,
        [req.params.id],
      );

      if (!item) return res.status(404).json({ error: "Not found." });
      return res.json(item);
    });

    router.post(`/${name}`, (req, res) => {
      let values;
      try {
        values = pickFields(req.body || {}, options);
      } catch (error) {
        return res.status(400).json({ error: error.message });
      }

      const keys = Object.keys(values);
      const { lastInsertRowid } = run(
        db,
        `INSERT INTO ${options.table} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`,
        Object.values(values),
      );

      return res.status(201).json(
        get(db, `SELECT * FROM ${options.table} WHERE id = ?`, [
          lastInsertRowid,
        ]),
      );
    });

    router.patch(`/${name}/:id`, (req, res) => {
      let values;
      try {
        values = pickFields(req.body || {}, options, true);
      } catch (error) {
        return res.status(400).json({ error: error.message });
      }

      const keys = Object.keys(values);

      if (keys.length === 0) {
        return res.status(400).json({ error: "No fields to update." });
      }

      const { changes } = run(
        db,
        `UPDATE ${options.table} SET ${keys.map((key) => `${key} = ?`).join(", ")} WHERE id = ?`,
        [...Object.values(values), req.params.id],
      );

      if (!changes) return res.status(404).json({ error: "Not found." });

      return res.json(
        get(db, `SELECT * FROM ${options.table} WHERE id = ?`, [
          req.params.id,
        ]),
      );
    });

    router.delete(`/${name}/:id`, (req, res) => {
      const { changes } = run(
        db,
        `DELETE FROM ${options.table} WHERE id = ?`,
        [req.params.id],
      );

      if (!changes) return res.status(404).json({ error: "Not found." });
      return res.json({ message: "Deleted." });
    });
  }

  router.get("/settings", (_req, res) => {
    const rows = all(db, "SELECT key, value FROM settings");
    res.json(Object.fromEntries(rows.map((row) => [row.key, row.value])));
  });

  router.patch("/settings", (req, res) => {
    const entries = Object.entries(req.body || {}).filter(
      ([key, value]) => !key.startsWith("subscriber:") && typeof value === "string",
    );

    const statement = db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);

    for (const [key, value] of entries) {
      statement.run(key, value.slice(0, 2000));
    }

    res.json({ message: "Settings saved." });
  });

  return router;
}
