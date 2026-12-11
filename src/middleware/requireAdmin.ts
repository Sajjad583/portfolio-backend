import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { readSession, SESSION_COOKIE, type AdminSession } from "../services/session.js";
import { forbidden, unauthorized } from "../utils/HttpError.js";

declare module "express-serve-static-core" {
  interface Request {
    admin?: AdminSession;
  }
}

/** Lets the request through only with a valid session for an email listed in ADMIN_EMAILS. */
export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const session = await readSession(req.cookies?.[SESSION_COOKIE]);
  if (!session) throw unauthorized();
  if (!env.adminEmails.includes(session.email.toLowerCase())) throw forbidden("This account is not an admin");
  req.admin = session;
  next();
}

/**
 * Mutating admin requests must be JSON. Browsers cannot send cross-site JSON without a CORS preflight,
 * which (with SameSite=Lax cookies) blocks CSRF.
 */
export function requireJson(req: Request, _res: Response, next: NextFunction) {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !req.is("application/json")) {
    throw unauthorized("JSON requests only");
  }
  next();
}
