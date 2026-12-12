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
      await mongoose.connect(url, { dbName: env.mongoDbName, serverSelectionTimeoutMS: 10000, maxPoolSize: 5 });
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
let pending: Promise<void> | null = null;
/** Last connection error (shown by /api/health), null once connected. */
export let lastDbError: string | null = null;

/**
 * Makes sure MongoDB is connected right now. On Vercel the function is frozen between requests and the socket can
 * drop while frozen, so a connection that worked earlier may be gone: this checks the live state on every call and
 * reconnects when needed (it never trusts an old "connected" result). Concurrent callers share one attempt.
 */
export function connectDb(): Promise<void> {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  pending ??= (async () => {
    /* a dropped connection the driver is still trying to revive (state 2/3): start clean instead of waiting on it */
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect().catch(() => {});
    await connectWithFallback();
    lastDbError = null;
  })()
    .catch((err) => {
      lastDbError = err instanceof Error ? err.message.slice(0, 200) : String(err);
      throw err;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

export async function disconnectDb() {
  pending = null;
  await mongoose.disconnect();
}
