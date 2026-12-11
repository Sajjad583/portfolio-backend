/*
 * Fills MongoDB with the content the site currently ships (src/seed/content.json, exported from
 * frontend/src/data). Only empty collections are filled, so admin edits are never overwritten.
 *   npm run seed          fill empty collections
 *   npm run seed:force    replace every collection with the snapshot
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isCollection } from "../config/collections.js";
import { connectDb, disconnectDb } from "../config/db.js";
import { ContentItem } from "../models/ContentItem.js";

async function main() {
  const force = process.argv.includes("--force");
  const snapshot = JSON.parse(readFileSync(join(process.cwd(), "src/seed/content.json"), "utf8")) as Record<string, unknown[]>;

  await connectDb();
  for (const [key, items] of Object.entries(snapshot)) {
    if (!isCollection(key)) continue;
    const existing = await ContentItem.countDocuments({ collectionKey: key });
    if (existing && !force) {
      console.log(`skip  ${key} (${existing} items already)`);
      continue;
    }
    if (force) await ContentItem.deleteMany({ collectionKey: key });
    await ContentItem.insertMany(items.map((data, order) => ({ collectionKey: key, order, published: true, data })));
    console.log(`seed  ${key}: ${items.length}`);
  }
  await disconnectDb();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
