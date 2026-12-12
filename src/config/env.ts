import { createHash } from "node:crypto";
import { z } from "zod";

/* Every environment variable the API reads, validated once at startup. */
const list = (v: string | undefined) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/* "admin.example.com" → "https://admin.example.com" */
const withScheme = (v: unknown) => (typeof v === "string" && v.trim() && !/^https?:\/\//i.test(v.trim()) ? "https://" + v.trim() : v);

const schema = z.object({
  NODE_ENV: z.string().default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URL: z.string().optional(),
  MONGO_LEGACY_STRING: z.string().optional(),
  MONGO_DB_NAME: z.string().default("portfolio"),
  APP_USER: z.string().optional(),
  APP_PASSWORD: z.string().optional(),
  MAIL_TO: z.string().optional(),
  ADMIN_EMAILS: z.string().optional(),
  JWT_SECRET: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  GITHUB_ALLOWED_USERS: z.string().optional(),
  ADMIN_URL: z.preprocess(withScheme, z.url()).default("http://localhost:3200"),
  SITE_URL: z.string().default("http://localhost:3100"),
  REVALIDATE_SECRET: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_FOLDER: z.string().default("portfolio"),
});

/* blank values ("NAME=" with nothing after it) count as not set, so defaults apply */
const raw: Record<string, string | undefined> = Object.fromEntries(
  Object.entries(process.env).filter(([, v]) => v !== undefined && v.trim() !== ""),
);

/*
 * Each variable is checked on its own. A bad value never stops the API (on Vercel that would crash every
 * request); it is logged, replaced by its default, and its NAME is listed in configProblems (shown by /api/health).
 */
export const configProblems: string[] = [];
const out: Record<string, unknown> = {};
for (const [name, field] of Object.entries(schema.shape) as [string, z.ZodType][]) {
  const r = field.safeParse(raw[name]);
  if (r.success) out[name] = r.data;
  else {
    configProblems.push(name);
    console.error(`Environment variable ${name} is invalid (${r.error.issues[0]?.message}); using its default`);
    out[name] = field.safeParse(undefined).data;
  }
}
const e = out as z.infer<typeof schema>;
const blank = (v?: string) => (v && v.trim() ? v.trim() : undefined);

export const env = {
  isProd: e.NODE_ENV.trim().toLowerCase() === "production",
  port: e.PORT,
  /* tried in order: the SRV string first, the legacy (non-SRV) string if SRV DNS lookups fail */
  mongoUrls: [blank(e.MONGO_URL), blank(e.MONGO_LEGACY_STRING)].filter((v): v is string => Boolean(v)),
  mongoDbName: e.MONGO_DB_NAME,
  mail: {
    user: blank(e.APP_USER),
    /* Google shows app passwords in groups of four; spaces are not part of it */
    pass: blank(e.APP_PASSWORD)?.replace(/\s+/g, ""),
    to: blank(e.MAIL_TO) ?? blank(e.APP_USER),
  },
  /* defaults to the Gmail in APP_USER, so no extra setting is needed */
  adminEmails: (list(e.ADMIN_EMAILS).length ? list(e.ADMIN_EMAILS) : list(e.APP_USER)).map((s) => s.toLowerCase()),
  /* JWT_SECRET if set; otherwise derived from secrets already in .env (changing them signs the admin out) */
  jwtSecret:
    blank(e.JWT_SECRET) ??
    (blank(e.APP_PASSWORD) && (blank(e.MONGO_URL) ?? blank(e.MONGO_LEGACY_STRING))
      ? createHash("sha256").update("sa-admin-session:" + e.APP_PASSWORD + ":" + (e.MONGO_URL ?? e.MONGO_LEGACY_STRING)).digest("hex")
      : undefined),
  google: { id: blank(e.GOOGLE_CLIENT_ID), secret: blank(e.GOOGLE_CLIENT_SECRET) },
  github: { id: blank(e.GITHUB_CLIENT_ID), secret: blank(e.GITHUB_CLIENT_SECRET) },
  githubAllowedUsers: list(e.GITHUB_ALLOWED_USERS).map((login) => login.toLowerCase()),
  adminUrl: e.ADMIN_URL.replace(/\/+$/, ""),
  siteUrls: list(e.SITE_URL).map((s) => (withScheme(s) as string).replace(/\/+$/, "")),
  revalidateSecret: blank(e.REVALIDATE_SECRET),
  cloudinary: {
    cloudName: blank(e.CLOUDINARY_CLOUD_NAME),
    apiKey: blank(e.CLOUDINARY_API_KEY),
    apiSecret: blank(e.CLOUDINARY_API_SECRET),
    /* every upload goes under this folder in your Cloudinary media library */
    folder: e.CLOUDINARY_FOLDER.replace(/^\/+|\/+$/g, "") || "portfolio",
  },
} as const;

export const mailEnabled = Boolean(env.mail.user && env.mail.pass && env.mail.to);
export const mediaEnabled = Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
export const authEnabled = Boolean(env.jwtSecret && env.jwtSecret.length >= 32 && env.adminEmails.length);
