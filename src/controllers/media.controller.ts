import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { HttpError } from "../utils/HttpError.js";
import { deleteMedia, listMedia, uploadBuffer } from "../services/media.js";

const MAX_MB = 10;
const ALLOWED = /^(image\/(jpeg|png|webp|gif|avif|svg\+xml)|application\/pdf)$/;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.test(file.mimetype) ? cb(null, true) : cb(new HttpError(415, "Only images (JPG, PNG, WebP, GIF, AVIF, SVG) and PDFs")),
});

/**
 * Multipart guard + parser for one field named "file". The custom header can't be sent by a cross-site form, so
 * this keeps the same CSRF protection the JSON-only rule gives the other admin routes.
 */
export function receiveFile(req: Request, res: Response, next: NextFunction) {
  if (req.get("x-requested-with") !== "fetch") return next(new HttpError(400, "Upload from the admin panel"));
  upload.single("file")(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      return next(new HttpError(err.code === "LIMIT_FILE_SIZE" ? 413 : 400, err.code === "LIMIT_FILE_SIZE" ? `Files must be under ${MAX_MB} MB` : err.message));
    }
    next(err);
  });
}

/** POST /api/admin/media (multipart: file, optional folder) */
export async function uploadFile(req: Request, res: Response) {
  if (!req.file) throw new HttpError(400, "Choose a file to upload");
  const folder = typeof req.body?.folder === "string" ? req.body.folder.replace(/[^a-z0-9/_-]/gi, "").slice(0, 60) : "";
  const item = await uploadBuffer(req.file.buffer, { name: req.file.originalname, subfolder: folder || "uploads" });
  res.status(201).json({ item });
}

/** GET /api/admin/media?cursor= */
export async function list(req: Request, res: Response) {
  const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined;
  res.json(await listMedia(cursor));
}

/** DELETE /api/admin/media?id=<publicId> */
export async function remove(req: Request, res: Response) {
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!id) throw new HttpError(400, "Missing id");
  await deleteMedia(id);
  res.json({ deleted: true });
}
