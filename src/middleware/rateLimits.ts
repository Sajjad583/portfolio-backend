import { rateLimit } from "express-rate-limit";

const base = { standardHeaders: "draft-8" as const, legacyHeaders: false, message: { error: "Too many requests, try again later" } };

/** Contact form: 5 requests per 15 minutes per visitor. */
export const contactLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 5 });
/** Sign-in endpoints. */
export const authLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 40 });
/** Everything else under /api. */
export const apiLimiter = rateLimit({ ...base, windowMs: 60 * 1000, limit: 300 });
