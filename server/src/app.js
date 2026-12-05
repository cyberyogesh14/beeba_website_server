import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import cors from "cors";
import express from "express";

import adminRoutes from "./routes/admin.js";
import authRoutes from "./routes/auth.js";
import publicRoutes from "./routes/public.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, "..");
const projectRoot = path.resolve(serverRoot, "..");

const firstExisting = (...candidates) =>
  candidates.find((candidate) => candidate && fs.existsSync(candidate)) || null;

const securityHeaders = (_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "SAMEORIGIN");
  res.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
};

export function createApp(db, options = {}) {
  const clientDist =
    options.clientDist || process.env.CLIENT_DIST || path.join(projectRoot, "client/dist");
  const adminDist =
    options.adminDist || process.env.ADMIN_DIST || path.join(serverRoot, "admin/dist");

  const siteAssets = firstExisting(
    process.env.SITE_ASSETS_DIR,
    path.join(clientDist, "site-assets"),
    path.join(projectRoot, "client/public/site-assets"),
    path.join(projectRoot, "client/src/assets"),
    path.join(serverRoot, "../client/src/assets"),
  );

  const app = express();
  app.disable("x-powered-by");

  if (process.env.TRUST_PROXY === "true") {
    app.set("trust proxy", 1);
  }

  const allowedOrigins = process.env.CLIENT_ORIGIN?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(securityHeaders);
  app.use(
    cors({
      origin: allowedOrigins?.length
        ? allowedOrigins
        : process.env.NODE_ENV === "production"
          ? false
          : true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "150kb" }));

  app.use("/api/auth", authRoutes);
  app.use("/api/public", publicRoutes(db));
  app.use("/api/admin", adminRoutes(db));

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  if (siteAssets) {
    app.use("/site-assets", express.static(siteAssets));
  }

  if (fs.existsSync(adminDist)) {
    app.use("/admin", express.static(adminDist));
    app.use("/admin", (req, res, next) => {
      if (req.method !== "GET") return next();
      return res.sendFile(path.join(adminDist, "index.html"));
    });
  }

  app.get("/health", async (_req, res) => {
    try {
      await db.command({ ping: 1 });
      const bookings = await db.collection("bookings").countDocuments();
      res.json({ ok: true, uptime: process.uptime(), bookings });
    } catch {
      res.status(503).json({ ok: false, error: "Database unavailable." });
    }
  });

  if (fs.existsSync(path.join(clientDist, "index.html"))) {
    app.use(express.static(clientDist));
    app.use((req, res, next) => {
      if (req.method !== "GET") return next();
      return res.sendFile(path.join(clientDist, "index.html"));
    });
  } else {
    app.get("/", (_req, res) => {
      res.type("html").send(
        "<h1>Beeba Boys API</h1><p>Client build not found. Run <code>npm run client:build</code> in the project root, or use <code>/admin</code> for the dashboard.</p>",
      );
    });
  }

  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(500).json({ error: "Something went wrong." });
  });

  return app;
}

export default createApp;
