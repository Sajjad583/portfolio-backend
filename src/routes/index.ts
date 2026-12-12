import { Router } from "express";
import mongoose from "mongoose";
import { lastDbError } from "../config/db.js";
import { authEnabled, mediaEnabled, configProblems, mailEnabled } from "../config/env.js";
import { adminRoutes } from "./admin.routes.js";
import { authRoutes } from "./auth.routes.js";
import { publicRoutes } from "./public.routes.js";

export const api = Router();

api.get("/health", (_req, res) => {
  const db = mongoose.connection.readyState === 1 ? "up" : "down";
  res.status(db === "up" ? 200 : 503).json({
    ok: db === "up",
    db,
    dbError: db === "up" ? undefined : (lastDbError ?? undefined),
    mail: mailEnabled,
    auth: authEnabled,
    media: mediaEnabled,
    /* names only (never values) of environment variables that were invalid and fell back to defaults */
    invalidSettings: configProblems.length ? configProblems : undefined,
  });
});
api.use("/auth", authRoutes);
api.use("/admin", adminRoutes);
api.use("/", publicRoutes);
