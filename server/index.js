import "dotenv/config";

import { createApp } from "./src/app.js";
import { validateProductionConfig } from "./src/auth.js";
import { connectDatabase, initializeDatabase } from "./src/db.js";

const port = Number(process.env.PORT) || 4000;

let server;
let client;
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  const closeClient = async () => {
    if (client) await client.close().catch(() => {});
  };

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  await closeClient();
  process.exit(0);
}

async function main() {
  validateProductionConfig();

  const connection = await connectDatabase();
  client = connection.client;

  await initializeDatabase(connection.db);

  const app = createApp(connection.db);

  server = app.listen(port, () => {
    console.log(`Beeba Boys API + admin running on http://localhost:${port}`);
    console.log(`Storefront: http://localhost:${port}/`);
    console.log(`Admin:      http://localhost:${port}/admin/`);
  });

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

main().catch(async (error) => {
  console.error("Failed to start Beeba Boys server:", error.message);
  if (client) await client.close().catch(() => {});
  process.exit(1);
});
