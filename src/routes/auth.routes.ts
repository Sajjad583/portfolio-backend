import { Router } from "express";
import * as auth from "../controllers/auth.controller.js";
import { authLimiter } from "../middleware/rateLimits.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

export const authRoutes = Router();
/* the strict limit is for the sign-in steps only; /me runs on every admin page (general API limit applies) */
authRoutes.get("/providers", auth.providers);
authRoutes.get("/google", authLimiter, auth.googleStart);
authRoutes.get("/google/callback", authLimiter, auth.googleCallback);
authRoutes.get("/github", authLimiter, auth.githubStart);
authRoutes.get("/github/callback", authLimiter, auth.githubCallback);
authRoutes.get("/me", requireAdmin, auth.me);
authRoutes.post("/logout", auth.logout);
