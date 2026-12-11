import { Router } from "express";
import mongoose from "mongoose";
import { mailEnabled, authEnabled } from "../config/env.js";
import { adminRoutes } from "./admin.routes.js";
import { authRoutes } from "./auth.routes.js";
import { publicRoutes } from "./public.routes.js";

export const api = Router();

api.get("/health", (_req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 ? "up" : "down", mail: mailEnabled, auth: authEnabled });
});
api.use("/auth", authRoutes);
api.use("/admin", adminRoutes);
api.use("/", publicRoutes);
