import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` });
}

/** Turns every thrown error into a JSON response; hides internals in production. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, details: err.details });
    return;
  }
  if (err instanceof mongoose.Error.CastError || err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ error: err.message });
    return;
  }
  const e = err as { type?: string; status?: number; message?: string };
  if (e?.type === "entity.parse.failed" || e?.type === "entity.too.large") {
    res.status(e.status ?? 400).json({ error: e.type === "entity.too.large" ? "Request is too large" : "Invalid JSON" });
    return;
  }
  console.error(err);
  res.status(500).json({ error: env.isProd ? "Something went wrong" : (e?.message ?? "Server error") });
}
