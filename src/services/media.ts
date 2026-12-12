import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { env, mediaEnabled } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

if (mediaEnabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export type MediaItem = {
  url: string;
  publicId: string;
  format: string;
  bytes: number;
  width?: number;
  height?: number;
  createdAt: string;
};

const toItem = (r: UploadApiResponse | Record<string, any>): MediaItem => ({
  url: r.secure_url,
  publicId: r.public_id,
  format: r.format ?? "",
  bytes: r.bytes ?? 0,
  width: r.width,
  height: r.height,
  createdAt: r.created_at,
});

function ensureEnabled() {
  if (!mediaEnabled) {
    throw new HttpError(503, "Image uploads are not configured: set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET");
  }
}

/** Turns a file name into a safe Cloudinary public id ("My Photo.JPG" → "my-photo"). */
export const slugName = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9/_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "file";

/**
 * Uploads a file to Cloudinary under `<CLOUDINARY_FOLDER>/<subfolder>`. Same name + overwrite replaces the old
 * file (same URL path); otherwise Cloudinary keeps both by adding a suffix.
 */
export async function uploadBuffer(
  buffer: Buffer,
  opts: { name: string; subfolder?: string; overwrite?: boolean },
): Promise<MediaItem> {
  ensureEnabled();
  const folder = [env.cloudinary.folder, opts.subfolder?.replace(/^\/+|\/+$/g, "")].filter(Boolean).join("/");
  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder,
          public_id: slugName(opts.name),
          overwrite: opts.overwrite ?? false,
          unique_filename: !opts.overwrite,
          use_filename: true,
          resource_type: "auto",
        },
        (err, res) => (err || !res ? reject(err ?? new Error("Upload failed")) : resolve(res)),
      )
      .end(buffer);
  });
  return toItem(result);
}

/** Newest uploads in the portfolio folder (images first, then PDFs and other files). */
export async function listMedia(cursor?: string): Promise<{ items: MediaItem[]; next?: string }> {
  ensureEnabled();
  const res = await cloudinary.api.resources({
    type: "upload",
    prefix: env.cloudinary.folder + "/",
    max_results: 60,
    next_cursor: cursor,
    direction: "desc",
  });
  return { items: res.resources.map(toItem), next: res.next_cursor };
}

/** Deletes one file from Cloudinary. */
export async function deleteMedia(publicId: string) {
  ensureEnabled();
  if (!publicId.startsWith(env.cloudinary.folder + "/")) throw new HttpError(400, "That file is outside the portfolio folder");
  for (const resource_type of ["image", "raw", "video"] as const) {
    const r = await cloudinary.uploader.destroy(publicId, { resource_type, invalidate: true });
    if (r.result === "ok") return;
  }
  throw new HttpError(404, "File not found");
}
