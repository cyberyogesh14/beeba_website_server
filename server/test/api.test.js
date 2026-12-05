import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

import { MongoClient } from "mongodb";

import { createApp } from "../src/app.js";
import { hashPassword, verifyPassword } from "../src/auth.js";
import { initializeDatabase } from "../src/db.js";

let server;
let base;
let client;
let db;
let tempDir;
let mongod;
let mongodLogFd;
let sessionCookie = "";

const getFreePort = () =>
  new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

const waitForMongo = async (uri, timeoutMs = 30000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;

  while (Date.now() < deadline) {
    const probe = new MongoClient(uri, { serverSelectionTimeoutMS: 1000 });

    try {
      await probe.connect();
      await probe.db("admin").command({ ping: 1 });
      await probe.close();
      return;
    } catch (error) {
      lastError = error;
      await probe.close().catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }

  throw lastError || new Error("Timed out waiting for MongoDB.");
};

const startLocalMongo = async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "beeba-mongo-"));
  const dbPath = path.join(tempDir, "db");
  const logPath = path.join(tempDir, "mongod.log");
  fs.mkdirSync(dbPath, { recursive: true });
  mongodLogFd = fs.openSync(logPath, "w");

  const port = await getFreePort();
  mongod = spawn(
    "mongod",
    [
      "--dbpath",
      dbPath,
      "--port",
      String(port),
      "--bind_ip",
      "127.0.0.1",
      "--nounixsocket",
      "--quiet",
    ],
    { stdio: ["ignore", mongodLogFd, mongodLogFd] },
  );

  const exit = new Promise((_, reject) => {
    mongod.once("error", (error) =>
      reject(new Error(`Unable to start mongod: ${error.message}`)),
    );
    mongod.once("exit", (code) =>
      reject(new Error(`mongod exited early with code ${code}`)),
    );
  });

  const uri = `mongodb://127.0.0.1:${port}`;

  try {
    await Promise.race([waitForMongo(uri), exit]);
  } catch (error) {
    const log = fs.existsSync(logPath) ? fs.readFileSync(logPath, "utf8") : "";
    throw new Error(`${error.message}\n${log.slice(-2000)}`);
  }

  return uri;
};

const call = async (route, options = {}) => {
  const headers = { ...(options.headers || {}) };
  if (options.body) headers["Content-Type"] = "application/json";
  if (options.auth && sessionCookie) headers.Cookie = sessionCookie;

  const response = await fetch(`${base}${route}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  return { response, data };
};

before(async () => {
  process.env.NODE_ENV = "test";
  process.env.ADMIN_USERNAME = "admin";
  delete process.env.ADMIN_PASSWORD_HASH;
  delete process.env.ADMIN_PASSWORD;
  delete process.env.COOKIE_SECURE;

  if (process.env.MONGODB_URI_TEST) {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "beeba-test-"));
  }

  const uri = process.env.MONGODB_URI_TEST || (await startLocalMongo());

  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();

  db = client.db(`beeba_test_${process.pid}_${Date.now()}`);
  await initializeDatabase(db);

  const app = createApp(db, {
    clientDist: path.join(tempDir, "missing-client"),
    adminDist: path.join(tempDir, "missing-admin"),
  });

  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });

  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  if (db) {
    await db.dropDatabase().catch(() => {});
  }

  if (client) {
    await client.close().catch(() => {});
  }

  if (mongod) {
    const exited = new Promise((resolve) => mongod.once("exit", resolve));
    mongod.kill("SIGTERM");
    await Promise.race([
      exited,
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
  }

  if (mongodLogFd) {
    try {
      fs.closeSync(mongodLogFd);
    } catch {
      // already closed
    }
  }

  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test("health check reports the database is reachable", async () => {
  const { response, data } = await call("/health");
  assert.equal(response.status, 200);
  assert.equal(data.ok, true);
  assert.equal(typeof data.bookings, "number");
});

test("public site returns seeded content", async () => {
  const { response, data } = await call("/api/public/site");
  assert.equal(response.status, 200);
  assert.equal(data.settings.name, "Beeba Boys");
  assert.ok(data.services.length > 0);
  assert.ok(data.barbers.length > 0);
  assert.ok(data.gallery.length > 0);
  assert.ok(data.testimonials.length > 0);
  assert.match(data.services[0].id, /^[0-9a-f]{24}$/);
});

test("public booking validates input and stores valid requests", async () => {
  const invalid = await call("/api/public/bookings", {
    method: "POST",
    body: { name: "A", phone: "123", service: "", date: "nope", time: "99:99" },
  });
  assert.equal(invalid.response.status, 400);

  const valid = await call("/api/public/bookings", {
    method: "POST",
    body: {
      name: "Test Client",
      phone: "0400000000",
      service: "Skin Fade",
      date: "2999-01-01",
      time: "10:30",
      notes: "Test booking",
    },
  });
  assert.equal(valid.response.status, 201);
  assert.match(valid.data.id, /^[0-9a-f]{24}$/);
  assert.equal(valid.data.message, "Booking request received.");
});

test("public enquiry validates and stores messages", async () => {
  const invalid = await call("/api/public/enquiries", {
    method: "POST",
    body: { name: "A", phone: "123", message: "hi" },
  });
  assert.equal(invalid.response.status, 400);

  const valid = await call("/api/public/enquiries", {
    method: "POST",
    body: {
      name: "Test Client",
      phone: "0400000000",
      email: "test@example.com",
      message: "I would like a keratin treatment.",
    },
  });
  assert.equal(valid.response.status, 201);
  assert.match(valid.data.id, /^[0-9a-f]{24}$/);
  assert.equal(valid.data.message, "Enquiry received.");
});

test("newsletter rejects bad emails and stores subscriptions idempotently", async () => {
  const invalid = await call("/api/public/newsletter", {
    method: "POST",
    body: { email: "not-an-email" },
  });
  assert.equal(invalid.response.status, 400);

  const first = await call("/api/public/newsletter", {
    method: "POST",
    body: { email: "Subscriber@Example.com" },
  });
  assert.equal(first.response.status, 201);

  const second = await call("/api/public/newsletter", {
    method: "POST",
    body: { email: "subscriber@example.com" },
  });
  assert.equal(second.response.status, 201);

  const stored = await db
    .collection("subscribers")
    .countDocuments({ email: "subscriber@example.com" });
  assert.equal(stored, 1);
});

test("admin endpoints require authentication", async () => {
  const { response } = await call("/api/admin/dashboard");
  assert.equal(response.status, 401);
});

test("login rejects bad credentials and sets a session cookie", async () => {
  const bad = await call("/api/auth/login", {
    method: "POST",
    body: { username: "admin", password: "wrong" },
  });
  assert.equal(bad.response.status, 401);

  const good = await call("/api/auth/login", {
    method: "POST",
    body: { username: "admin", password: "beebaboys2026" },
  });
  assert.equal(good.response.status, 200);

  const cookies = good.response.headers.getSetCookie();
  const session = cookies.find((c) => c.startsWith("beeba_admin_session="));
  assert.ok(session);
  sessionCookie = session.split(";")[0];

  const me = await call("/api/auth/me", { auth: true });
  assert.equal(me.response.status, 200);
  assert.equal(me.data.admin.username, "admin");
});

test("dashboard returns statistics and activity arrays", async () => {
  const { response, data } = await call("/api/admin/dashboard", { auth: true });
  assert.equal(response.status, 200);
  assert.ok(data.stats.bookings >= 1);
  assert.ok(data.stats.services > 0);
  assert.ok(Array.isArray(data.bookingsByStatus));
  assert.ok(Array.isArray(data.weekly));
  assert.equal(data.weekly.length, 7);
  assert.ok(Array.isArray(data.recentBookings));
  assert.ok(Array.isArray(data.upcoming));
  assert.ok(Array.isArray(data.recentEnquiries));
});

test("admin list supports pagination", async () => {
  const { response, data } = await call(
    "/api/admin/services?limit=2&offset=0",
    { auth: true },
  );
  assert.equal(response.status, 200);
  assert.equal(data.items.length, 2);
  assert.ok(data.total >= 30);
  assert.equal(data.limit, 2);
  assert.equal(data.offset, 0);
});

test("admin can create, update, filter and delete a booking", async () => {
  const created = await call("/api/admin/bookings", {
    method: "POST",
    auth: true,
    body: {
      name: "Admin Client",
      phone: "0411111111",
      service: "Skin Fade",
      barber: "Ramesh",
      date: "2999-02-02",
      time: "11:00",
    },
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.data.status, "pending");
  assert.equal(created.data.source, "website");

  const id = created.data.id;
  assert.match(id, /^[0-9a-f]{24}$/);

  const invalid = await call(`/api/admin/bookings/${id}`, {
    method: "PATCH",
    auth: true,
    body: { status: "nonsense" },
  });
  assert.equal(invalid.response.status, 400);

  const unknownField = await call(`/api/admin/bookings/${id}`, {
    method: "PATCH",
    auth: true,
    body: { notARealField: "value" },
  });
  assert.equal(unknownField.response.status, 400);

  const updated = await call(`/api/admin/bookings/${id}`, {
    method: "PATCH",
    auth: true,
    body: { status: "confirmed" },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.status, "confirmed");

  const list = await call("/api/admin/bookings?status=confirmed&search=Admin", {
    auth: true,
  });
  assert.equal(list.response.status, 200);
  assert.ok(list.data.items.some((item) => item.id === id));

  const removed = await call(`/api/admin/bookings/${id}`, {
    method: "DELETE",
    auth: true,
  });
  assert.equal(removed.response.status, 200);
  assert.equal(removed.data.message, "Deleted.");
});

test("invalid and missing ObjectIds return 404", async () => {
  const malformed = await call("/api/admin/bookings/not-an-object-id", {
    auth: true,
  });
  assert.equal(malformed.response.status, 404);

  const missingId = "0123456789abcdef01234567";

  const missing = await call(`/api/admin/bookings/${missingId}`, {
    auth: true,
  });
  assert.equal(missing.response.status, 404);

  const patch = await call(`/api/admin/bookings/${missingId}`, {
    method: "PATCH",
    auth: true,
    body: { status: "confirmed" },
  });
  assert.equal(patch.response.status, 404);

  const remove = await call(`/api/admin/bookings/${missingId}`, {
    method: "DELETE",
    auth: true,
  });
  assert.equal(remove.response.status, 404);
});

test("admin settings can be read and saved without leaking subscribers", async () => {
  await db
    .collection("settings")
    .insertOne({ key: "subscriber:legacy@example.com", value: "2026-01-01" });

  const before = await call("/api/admin/settings", { auth: true });
  assert.equal(before.response.status, 200);
  assert.equal(before.data["subscriber:legacy@example.com"], undefined);

  const saved = await call("/api/admin/settings", {
    method: "PATCH",
    auth: true,
    body: { tagline: "Sharp Cuts, Clean Fades" },
  });
  assert.equal(saved.response.status, 200);

  const after = await call("/api/admin/settings", { auth: true });
  assert.equal(after.data.tagline, "Sharp Cuts, Clean Fades");
});

test("admin validates service categories and gallery image URLs", async () => {
  const badService = await call("/api/admin/services", {
    method: "POST",
    auth: true,
    body: { category: "invalid", name: "Test Cut" },
  });
  assert.equal(badService.response.status, 400);

  const goodService = await call("/api/admin/services", {
    method: "POST",
    auth: true,
    body: { category: "mens", name: "Executive Cut", price: "$35" },
  });
  assert.equal(goodService.response.status, 201);
  assert.equal(goodService.data.category, "mens");

  await call(`/api/admin/services/${goodService.data.id}`, {
    method: "DELETE",
    auth: true,
  });

  const badGallery = await call("/api/admin/gallery", {
    method: "POST",
    auth: true,
    body: {
      title: "XSS Test",
      tag: "Haircut",
      image_url: "javascript:alert(1)",
    },
  });
  assert.equal(badGallery.response.status, 400);

  const goodGallery = await call("/api/admin/gallery", {
    method: "POST",
    auth: true,
    body: {
      title: "Fresh Fade",
      tag: "Haircut",
      image_url: "/site-assets/gallery1.jpg",
    },
  });
  assert.equal(goodGallery.response.status, 201);

  await call(`/api/admin/gallery/${goodGallery.data.id}`, {
    method: "DELETE",
    auth: true,
  });
});

test("unknown API routes return JSON 404", async () => {
  const { response, data } = await call("/api/does-not-exist");
  assert.equal(response.status, 404);
  assert.equal(data.error, "Not found.");
});

test("password hashes verify without storing plaintext", () => {
  const original = process.env.ADMIN_PASSWORD_HASH;
  const hash = hashPassword("super-secret");

  assert.match(hash, /^scrypt\$/);
  assert.ok(!hash.includes("super-secret"));

  process.env.ADMIN_PASSWORD_HASH = hash;
  try {
    assert.equal(verifyPassword("super-secret"), true);
    assert.equal(verifyPassword("wrong"), false);
  } finally {
    if (original === undefined) delete process.env.ADMIN_PASSWORD_HASH;
    else process.env.ADMIN_PASSWORD_HASH = original;
  }
});
