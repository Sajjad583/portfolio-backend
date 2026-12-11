import { SignJWT, jwtVerify } from "jose";
import type { Response, CookieOptions } from "express";
import { env } from "../config/env.js";

/* Admin session: a signed JWT in an httpOnly cookie. */
export const SESSION_COOKIE = "sa_admin";
const MAX_AGE_S = 60 * 60 * 24 * 7;

export type AdminSession = { email: string; name?: string; avatar?: string; provider: "google" | "github" };

const key = () => new TextEncoder().encode(env.jwtSecret!);

export const cookieOptions = (maxAgeMs?: number): CookieOptions => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: "lax",
  path: "/",
  ...(maxAgeMs !== undefined ? { maxAge: maxAgeMs } : {}),
});

export async function startSession(res: Response, s: AdminSession) {
  const token = await new SignJWT({ name: s.name, avatar: s.avatar, provider: s.provider })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(s.email)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_S}s`)
    .sign(key());
  res.cookie(SESSION_COOKIE, token, cookieOptions(MAX_AGE_S * 1000));
}

export async function readSession(token: string | undefined): Promise<AdminSession | null> {
  if (!token || !env.jwtSecret) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return {
      email: payload.sub,
      name: typeof payload.name === "string" ? payload.name : undefined,
      avatar: typeof payload.avatar === "string" ? payload.avatar : undefined,
      provider: payload.provider === "github" ? "github" : "google",
    };
  } catch {
    return null;
  }
}

export const endSession = (res: Response) => res.clearCookie(SESSION_COOKIE, cookieOptions());
