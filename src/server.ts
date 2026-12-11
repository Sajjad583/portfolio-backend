import { createApp } from "./app.js";
import { authEnabled, env, mailEnabled } from "./config/env.js";
import { connectDb, disconnectDb } from "./config/db.js";

/*
 * Entry point.
 * - Vercel: imports the default export and runs it as a function (no listen; MongoDB connects on the first request).
 * - Anywhere else (your computer, Render, Railway, a VPS): connects to MongoDB and listens on PORT.
 */
const app = createApp();
export default app;

if (!process.env.VERCEL) {
  await connectDb();
  const server = app.listen(env.port, () => {
    console.log(`API on http://localhost:${env.port}  (mail ${mailEnabled ? "on" : "off"}, admin sign-in ${authEnabled ? "on" : "off"})`);
  });
  const shutdown = (signal: string) => {
    console.log(`${signal}: shutting down`);
    server.close(() => void disconnectDb().finally(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}
