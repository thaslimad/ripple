import { app } from "./dist/app.js";
import { memoryStore } from "./dist/store.js";
import { github } from "./github.mjs";
const offline = process.argv.includes("--offline");
async function start() {
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid port");
  const db = offline
    ? { store: memoryStore() }
    : await (
        await import("./mongo.mjs")
      ).openMongo(
        process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ripple",
      );
  const server = app(db.store, offline ? undefined : github).listen(
    port,
    "127.0.0.1",
    () =>
      console.log(
        "Ripple on http://127.0.0.1:" + port,
        offline ? "(temporary demo)" : "(MongoDB)",
      ),
  );
  server.once("error", async (error) => {
    console.error(
      "Cannot listen on loopback port",
      port,
      error.code,
      "Check local permissions and PORT.",
    );
    process.exitCode = 1;
    await db.close?.();
  });
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => server.close(() => db.close?.()));
}
start().catch(() => {
  console.error(
    "Startup failed. Check PORT, dependencies and the MongoDB connection. Use npm run demo for temporary history.",
  );
  process.exitCode = 1;
});
