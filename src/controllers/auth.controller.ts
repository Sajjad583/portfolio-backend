import type { Request, Response } from "express";
import { decodeIdToken, generateCodeVerifier, generateState, GitHub, Google } from "arctic";
import { authEnabled, env } from "../config/env.js";
import { endSession, startSession, type AdminSession } from "../services/session.js";

/*
 * Google / GitHub sign-in for the admin panel. The admin app proxies /api/* to this API, so the
 * callback URLs and the session cookie live on the admin's own address.
 */
const callback = (p: "google" | "github") => `${env.adminUrl}/api/auth/${p}/callback`;
const google = () =>
  authEnabled && env.google.id && env.google.secret ? new Google(env.google.id, env.google.secret, callback("google")) : null;
const github = () =>
  authEnabled && env.github.id && env.github.secret && env.githubAllowedUsers.length
    ? new GitHub(env.github.id, env.github.secret, callback("github"))
    : null;

const TMP = { httpOnly: true, secure: env.isProd, sameSite: "lax" as const, path: "/api/auth", maxAge: 10 * 60 * 1000 };
const fail = (res: Response, code: string) => res.redirect(`${env.adminUrl}/login?error=${encodeURIComponent(code)}`);

async function finish(req: Request, res: Response, s: AdminSession | null) {
  res.clearCookie("oauth_state", { path: "/api/auth" });
  res.clearCookie("oauth_verifier", { path: "/api/auth" });
  if (!s) return fail(res, "no_email");
  if (!env.adminEmails.includes(s.email.toLowerCase())) return fail(res, "not_admin");
  await startSession(res, s);
  res.redirect(`${env.adminUrl}/`);
}

export function providers(_req: Request, res: Response) {
  res.json({ google: Boolean(google()), github: Boolean(github()), configured: authEnabled });
}

export function googleStart(_req: Request, res: Response) {
  const g = google();
  if (!g) return fail(res, "google_not_configured");
  const state = generateState();
  const verifier = generateCodeVerifier();
  res.cookie("oauth_state", state, TMP).cookie("oauth_verifier", verifier, TMP);
  res.redirect(g.createAuthorizationURL(state, verifier, ["openid", "email", "profile"]).toString());
}

export async function googleCallback(req: Request, res: Response) {
  const g = google();
  const { code, state } = req.query;
  if (!g || typeof code !== "string" || typeof state !== "string" || state !== req.cookies?.oauth_state || !req.cookies?.oauth_verifier) {
    return fail(res, "invalid_state");
  }
  try {
    const tokens = await g.validateAuthorizationCode(code, req.cookies.oauth_verifier);
    const c = decodeIdToken(tokens.idToken()) as { email?: string; email_verified?: boolean; name?: string; picture?: string };
    await finish(req, res, c.email && c.email_verified ? { email: c.email, name: c.name, avatar: c.picture, provider: "google" } : null);
  } catch {
    fail(res, "google_failed");
  }
}

export function githubStart(_req: Request, res: Response) {
  const g = github();
  if (!g) return fail(res, "github_not_configured");
  const state = generateState();
  res.cookie("oauth_state", state, TMP);
  res.redirect(g.createAuthorizationURL(state, ["read:user", "user:email"]).toString());
}

export async function githubCallback(req: Request, res: Response) {
  const g = github();
  const { code, state } = req.query;
  if (!g || typeof code !== "string" || typeof state !== "string" || state !== req.cookies?.oauth_state) return fail(res, "invalid_state");
  try {
    const tokens = await g.validateAuthorizationCode(code);
    const headers = { Authorization: `Bearer ${tokens.accessToken()}`, "User-Agent": "portfolio-admin", Accept: "application/vnd.github+json" };
    const [user, emails] = await Promise.all([
      fetch("https://api.github.com/user", { headers }).then(
        (r) => r.json() as Promise<{ name?: string; login?: string; avatar_url?: string }>,
      ),
      fetch("https://api.github.com/user/emails", { headers }).then(
        (r) => r.json() as Promise<{ email: string; verified: boolean; primary: boolean }[]>,
      ),
    ]);
    if (!user.login || !env.githubAllowedUsers.includes(user.login.toLowerCase())) {
      return fail(res, "github_not_allowed");
    }
    const verified = (Array.isArray(emails) ? emails : []).filter((e) => e.verified).map((e) => e.email);
    const email = verified.find((e) => env.adminEmails.includes(e.toLowerCase())) ?? verified[0];
    await finish(req, res, email ? { email, name: user.name || user.login, avatar: user.avatar_url, provider: "github" } : null);
  } catch {
    fail(res, "github_failed");
  }
}

export function me(req: Request, res: Response) {
  res.json({ user: req.admin });
}

export function logout(_req: Request, res: Response) {
  endSession(res);
  res.json({ ok: true });
}
