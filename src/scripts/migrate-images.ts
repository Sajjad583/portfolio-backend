/*
 * One-time move of the site's images to Cloudinary.
 *
 *   npm run images:migrate -- --dry     show what would be uploaded and changed, touch nothing
 *   npm run images:migrate -- --upload-only   upload to Cloudinary, leave the database as it is
 *   npm run images:migrate -- --only=projects,homeProjects   switch only these collections
 *   npm run images:migrate              upload, then point the database at the Cloudinary links
 *
 * Uploads every file in ../frontend/public/images (or the folder given with --dir=...) to
 * <CLOUDINARY_FOLDER>/images/... keeping the same names, so running it again just replaces the same files.
 * Then rewrites image fields in MongoDB (project covers and screenshots, service visuals, company logos, the hero
 * portrait) to the Cloudinary URLs and refreshes the public site.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { connectDb, disconnectDb } from "../config/db.js";
import { mediaEnabled } from "../config/env.js";
import { ContentItem } from "../models/ContentItem.js";
import { uploadBuffer } from "../services/media.js";
import { revalidateSite } from "../services/revalidate.js";

const IMAGE = /\.(jpe?g|png|webp|gif|avif|svg)$/i;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : IMAGE.test(name) ? [p] : [];
  });
}

async function main() {
  const dry = process.argv.includes("--dry");
  const dirArg = process.argv.find((a) => a.startsWith("--dir="))?.slice(6);
  const root = resolve(dirArg ?? join(process.cwd(), "../frontend/public/images"));
  if (!dry && !mediaEnabled) throw new Error("Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env first");

  const files = walk(root);
  console.log(`${files.length} images in ${root}${dry ? " (dry run)" : ""}`);

  /* "/images/logos/x.png" → Cloudinary URL */
  const urls = new Map<string, string>();
  for (const file of files) {
    const rel = relative(root, file).split("\\").join("/");
    const sitePath = `/images/${rel}`;
    if (dry) {
      urls.set(sitePath, `https://res.cloudinary.com/<cloud>/image/upload/.../images/${rel}`);
      continue;
    }
    const sub = rel.includes("/") ? `images/${rel.slice(0, rel.lastIndexOf("/"))}` : "images";
    const name = rel.slice(rel.lastIndexOf("/") + 1, -extname(rel).length);
    const item = await uploadBuffer(readFileSync(file), { name, subfolder: sub, overwrite: true });
    urls.set(sitePath, item.url);
    console.log(`  uploaded ${sitePath}`);
  }

  /* Resolve a stored value to a Cloudinary URL, or undefined when it isn't one of the uploaded images. */
  const resolveValue = (value: unknown, prefix = "/images/") => {
    if (typeof value !== "string" || /^https?:/i.test(value)) return undefined;
    return urls.get(value.startsWith("/") ? value : prefix + value);
  };
  const coverFor = (slug: string) =>
    [...urls.entries()].find(([path]) => new RegExp(`^/images/\\d\\d-${slug}\\.(jpe?g|png|webp)$`).test(path))?.[1];

  if (process.argv.includes("--upload-only")) {
    console.log(`uploaded ${urls.size} images; database unchanged (run without --upload-only to switch the site over)`);
    return;
  }

  await connectDb();
  const changed = new Set<string>();
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",").filter(Boolean);
  const items = await ContentItem.find(only?.length ? { collectionKey: { $in: only } } : {});
  for (const doc of items) {
    const data = doc.data as Record<string, any>;
    const edits: string[] = [];
    const set = (field: string, url: string | undefined, apply: (u: string) => void) => {
      if (!url) return;
      apply(url);
      edits.push(field);
    };

    switch (doc.collectionKey) {
      case "projects":
        set("cover", resolveValue(data.cover) ?? (data.cover ? undefined : coverFor(data.slug)), (u) => (data.cover = u));
        break;
      case "homeProjects":
        set("cover", resolveValue(data.cover), (u) => (data.cover = u));
        set("shot", resolveValue(data.shot), (u) => (data.shot = u));
        break;
      case "services":
        if (Array.isArray(data.image)) set("image", resolveValue(data.image[0]), (u) => (data.image[0] = u));
        break;
      case "companies":
        set("logo", resolveValue(data.logo, "/images/logos/"), (u) => (data.logo = u));
        break;
      case "settings":
        if (data.key === "home") {
          const portrait = urls.get("/images/sajjad-portrait.png");
          if (portrait && data.value.portrait !== portrait) set("portrait", portrait, (u) => (data.value.portrait = u));
        }
        break;
    }
    if (!edits.length) continue;
    changed.add(doc.collectionKey);
    console.log(`  ${doc.collectionKey}: ${edits.join(", ")} → Cloudinary`);
    if (!dry) {
      doc.markModified("data");
      await doc.save();
    }
  }

  if (!dry) await Promise.all([...changed].map((key) => revalidateSite(`content:${key}`)));
  console.log(dry ? "dry run: nothing changed" : `done: ${changed.size} collections now use Cloudinary images`);
  await disconnectDb();
}

main().catch(async (err) => {
  console.error(err instanceof Error ? err.message : err);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
