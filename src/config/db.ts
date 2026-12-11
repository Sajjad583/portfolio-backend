import mongoose from "mongoose";
import { env } from "./env.js";

mongoose.set("strictQuery", true);

/**
 * Connects with MONGO_URL, then MONGO_LEGACY_STRING if that fails. Some networks (and Windows DNS setups)
 * refuse the SRV lookup that "mongodb+srv://" needs; the legacy "mongodb://host1,host2…" string avoids it.
 */
export async function connectDb() {
  if (!env.mongoUrls.length) throw new Error("MONGO_URL (or MONGO_LEGACY_STRING) is not set");
  let last: unknown;
  for (const [i, url] of env.mongoUrls.entries()) {
    try {
      await mongoose.connect(url, { dbName: env.mongoDbName, serverSelectionTimeoutMS: 15000 });
      console.log(`MongoDB connected (db "${mongoose.connection.name}", ${i === 0 ? "primary" : "fallback"} string)`);
      return;
    } catch (err) {
      last = err;
      const label = i === 0 ? "first connection string" : "fallback connection string";
      console.warn(`MongoDB: ${label} failed: ${err instanceof Error ? err.message : err}`);
      await mongoose.disconnect().catch(() => {});
    }
  }
  throw last;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
