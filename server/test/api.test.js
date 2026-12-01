import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { DatabaseSync } from "node:sqlite";

import { createApp } from "../src/app.js";
import { createDatabase } from "../src/db.js";
import { hashPassword, verifyPassword } from "../src/auth.js";

let server;
let base;
let db;
let tempDir;
let sessionCookie = "";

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
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "beeba-test-"));
  db = createDatabase(DatabaseSync, path.join(tempDir, "test.sqlite"));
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
  await new Promise((resolve) => server.close(resolve));
  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test("health check reports the database is reachable", async () => {
  const { response, data } = await call("/health");
  assert.equal(response.status, 200);
  assert.equal(data.ok, true);
});

test("public site returns seeded content", async () => {
  const { response, data } = await call("/api/public/site");
  assert.equal(response.status, 200);
  assert.equal(data.settings.name, "Beeba Boys");
  assert.ok(data.services.length > 0);
  assert.ok(data.barbers.length > 0);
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
  assert.ok(valid.data.id);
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

  const id = created.data.id;

  const invalid = await call(`/api/admin/bookings/${id}`, {
    method: "PATCH",
    auth: true,
    body: { status: "nonsense" },
  });
  assert.equal(invalid.response.status, 400);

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
});

test("admin settings can be read and saved", async () => {
  const before = await call("/api/admin/settings", { auth: true });
  assert.equal(before.response.status, 200);

  const saved = await call("/api/admin/settings", {
    method: "PATCH",
    auth: true,
    body: { tagline: "Sharp Cuts, Clean Fades" },
  });
  assert.equal(saved.response.status, 200);

  const after = await call("/api/admin/settings", { auth: true });
  assert.equal(after.data.tagline, "Sharp Cuts, Clean Fades");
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
