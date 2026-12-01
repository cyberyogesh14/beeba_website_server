import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { createApp } from "./src/app.js";
import { createDatabase } from "./src/db.js";

const port = Number(process.env.PORT) || 4000;
const dbPath = path.resolve(
  process.cwd(),
  process.env.DB_PATH || "data/beeba.sqlite",
);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = createDatabase(DatabaseSync, dbPath);

const app = createApp(db);

app.listen(port, () => {
  console.log(`Beeba Boys API + admin running on http://localhost:${port}`);
  console.log(`Storefront: http://localhost:${port}/`);
  console.log(`Admin:      http://localhost:${port}/admin/`);
});
