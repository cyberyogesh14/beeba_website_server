import { MongoClient, ObjectId } from "mongodb";

import { COLLECTIONS } from "./collections.js";
import { seedDatabase } from "./seed.js";

export { COLLECTIONS };

export const DEFAULT_DB_NAME = "beeba_boys";

export function getMongoConfig(env = process.env) {
  const uri = String(env.MONGODB_URI || "").trim();

  if (!uri) {
    throw new Error(
      "MONGODB_URI is required. Set it to your MongoDB Atlas connection string.",
    );
  }

  return {
    uri,
    dbName: String(env.MONGODB_DB_NAME || DEFAULT_DB_NAME).trim() || DEFAULT_DB_NAME,
  };
}

export async function ensureIndexes(db) {
  await Promise.all([
    db
      .collection(COLLECTIONS.settings)
      .createIndex({ key: 1 }, { unique: true, name: "settings_key_unique" }),
    db
      .collection(COLLECTIONS.bookings)
      .createIndex({ created_at: -1 }, { name: "bookings_created_at" }),
    db
      .collection(COLLECTIONS.bookings)
      .createIndex({ status: 1 }, { name: "bookings_status" }),
    db
      .collection(COLLECTIONS.bookings)
      .createIndex({ date: 1, time: 1 }, { name: "bookings_date_time" }),
    db
      .collection(COLLECTIONS.enquiries)
      .createIndex({ created_at: -1 }, { name: "enquiries_created_at" }),
    db
      .collection(COLLECTIONS.enquiries)
      .createIndex({ status: 1 }, { name: "enquiries_status" }),
    db
      .collection(COLLECTIONS.services)
      .createIndex({ active: 1, sort_order: 1 }, { name: "services_active_sort" }),
    db
      .collection(COLLECTIONS.barbers)
      .createIndex({ active: 1, sort_order: 1 }, { name: "barbers_active_sort" }),
    db
      .collection(COLLECTIONS.gallery)
      .createIndex({ active: 1, sort_order: 1 }, { name: "gallery_active_sort" }),
    db
      .collection(COLLECTIONS.testimonials)
      .createIndex({ approved: 1, sort_order: 1 }, { name: "testimonials_approved_sort" }),
    db
      .collection(COLLECTIONS.subscribers)
      .createIndex({ email: 1 }, { unique: true, name: "subscribers_email_unique" }),
  ]);
}

export async function connectDatabase(config = getMongoConfig()) {
  const client = new MongoClient(config.uri, {
    appName: "beeba-boys-server",
    serverSelectionTimeoutMS:
      Number(process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS) || 10000,
    maxPoolSize: Number(process.env.MONGODB_MAX_POOL_SIZE) || 10,
  });

  try {
    await client.connect();
    const db = client.db(config.dbName);
    await ensureIndexes(db);
    return { client, db };
  } catch (error) {
    await client.close().catch(() => {});
    throw new Error(`Unable to connect to MongoDB: ${error.message}`);
  }
}

export async function initializeDatabase(db) {
  await ensureIndexes(db);
  await seedDatabase(db);
  return db;
}

const isObjectId = (value) =>
  typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);

export function toObjectId(value) {
  return isObjectId(value) ? new ObjectId(value) : null;
}

const pad = (value) => String(value).padStart(2, "0");

export function formatDateTime(value) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return value;

  return [
    `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`,
    `${pad(value.getUTCHours())}:${pad(value.getUTCMinutes())}:${pad(value.getUTCSeconds())}`,
  ].join(" ");
}

export function serializeDocument(document) {
  if (!document) return document;

  const { _id, ...rest } = document;
  const output = { id: _id ? String(_id) : undefined };

  for (const [key, value] of Object.entries(rest)) {
    output[key] = value instanceof Date ? formatDateTime(value) : value;
  }

  return output;
}

export const serializeDocuments = (documents) =>
  documents.map((document) => serializeDocument(document));
