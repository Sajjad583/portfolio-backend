import { createApp } from "./src/app.js";
import { authEnabled, env, mailEnabled } from "./src/config/env.js";
import { connectDb, disconnectDb } from "./src/config/db.js";

/*
 * Entry point (backend root, where Vercel looks for it).
 * - Vercel: uses the default export as a function. No listen(); MongoDB connects on the first request.
 * - Your computer / Render / Railway / VPS: connects to MongoDB, then listens on PORT.
 * No top-level await: Vercel may compile this file to CommonJS, where it would crash on start.
 */
const app = createApp();
export default app;

if (!process.env.VERCEL) {
  connectDb()
    .then(() => {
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
    })
    .catch((err) => {
      console.error("Could not start the API:", err);
      process.exit(1);
    });
}
