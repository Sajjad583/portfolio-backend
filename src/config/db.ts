import mongoose from "mongoose";
import { env } from "./env.js";

mongoose.set("strictQuery", true);

/**
 * Connects with MONGO_URL, then MONGO_LEGACY_STRING if that fails. Some networks (and Windows DNS setups)
 * refuse the SRV lookup that "mongodb+srv://" needs; the legacy "mongodb://host1,host2…" string avoids it.
 */
async function connectWithFallback() {
  if (!env.mongoUrls.length) throw new Error("MONGO_URL (or MONGO_LEGACY_STRING) is not set");
  let last: unknown;
  for (const [i, url] of env.mongoUrls.entries()) {
    try {
      await mongoose.connect(url, { dbName: env.mongoDbName, serverSelectionTimeoutMS: 15000 });
      console.log(`MongoDB connected (db "${mongoose.connection.name}", ${i === 0 ? "primary" : "fallback"} string)`);
      return;
    } catch (err) {
      last = err;
      console.warn(`MongoDB: ${i === 0 ? "first" : "fallback"} connection string failed: ${err instanceof Error ? err.message : err}`);
      await mongoose.disconnect().catch(() => {});
    }
  }
  throw last;
}

/* One shared connection per process. Serverless (Vercel) reuses it across requests on a warm instance. */
let connecting: Promise<void> | null = null;
/** Last connection error (shown by /api/health), null once connected. */
export let lastDbError: string | null = null;

export function connectDb(): Promise<void> {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  connecting ??= connectWithFallback().then(() => {
    lastDbError = null;
  }).catch((err) => {
    lastDbError = err instanceof Error ? err.message.slice(0, 200) : String(err);
    connecting = null; /* allow a retry on the next request */
    throw err;
  });
  return connecting;
}

export async function disconnectDb() {
  connecting = null;
  await mongoose.disconnect();
}
