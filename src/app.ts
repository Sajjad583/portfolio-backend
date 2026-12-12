import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import {
  contentSecurityPolicy,
  crossOriginOpenerPolicy,
  crossOriginResourcePolicy,
  originAgentCluster,
  referrerPolicy,
  strictTransportSecurity,
  xContentTypeOptions,
  xDnsPrefetchControl,
  xDownloadOptions,
  xFrameOptions,
  xPermittedCrossDomainPolicies,
  xPoweredBy,
  xXssProtection,
} from "helmet";
import morgan from "morgan";
import { connectDb } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimits.js";
import { api } from "./routes/index.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(
    contentSecurityPolicy(),
    crossOriginOpenerPolicy(),
    crossOriginResourcePolicy(),
    originAgentCluster(),
    referrerPolicy(),
    strictTransportSecurity(),
    xContentTypeOptions(),
    xDnsPrefetchControl(),
    xDownloadOptions(),
    xFrameOptions(),
    xPermittedCrossDomainPolicies(),
    xPoweredBy(),
    xXssProtection(),
  );
  /* The public site may call the API from the browser (contact form). The admin goes through its own proxy. */
  app.use(cors({ origin: [...env.siteUrls, env.adminUrl], methods: ["GET", "POST"], credentials: false, maxAge: 86400 }));
  app.use(express.json({ limit: "200kb" }));
  app.use(cookieParser());
  app.use(morgan(env.isProd ? "combined" : "dev"));

  app.get("/", (_req, res) => {
    res.json({ name: "portfolio-backend", api: "/api/health" });
  });
  /* make sure MongoDB is connected before any API route (first request on a cold serverless instance) */
  app.use("/api", apiLimiter, async (req, _res, next) => {
    try {
      await connectDb();
    } catch (err) {
      /* /api/health still answers (and shows the reason), and the contact form still emails the request;
         every other route returns a JSON 500 */
      if (req.path !== "/health" && !(req.method === "POST" && req.path === "/contact")) throw err;
    }
    next();
  }, api);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

/*
 * Vercel auto-detects src/app.ts as the entry file and runs its DEFAULT export, so the ready app is
 * exported here. server.ts (local / other hosts) imports this same instance.
 */
const app = createApp();
export default app;
