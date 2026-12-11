import { createApp } from "./app.js";
import { authEnabled, env, mailEnabled } from "./config/env.js";
import { connectDb, disconnectDb } from "./config/db.js";

await connectDb();
const server = createApp().listen(env.port, () => {
  console.log(`API on http://localhost:${env.port}  (mail ${mailEnabled ? "on" : "off"}, admin sign-in ${authEnabled ? "on" : "off"})`);
});

const shutdown = (signal: string) => {
  console.log(`${signal}: shutting down`);
  server.close(() => void disconnectDb().finally(() => process.exit(0)));
  setTimeout(() => process.exit(1), 10000).unref();
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
