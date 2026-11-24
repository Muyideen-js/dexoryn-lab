import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { config } from "./config.js";
import { api } from "./api.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((_req, res, next) => {
  res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "DENY" });
  next();
});

app.use("/api", api);

if (config.prod) {
  const dist = path.join(root, "dist");
  app.use("/assets", express.static(path.join(dist, "assets"), { immutable: true, maxAge: "1y" }));
  app.use(express.static(dist, { index: false, maxAge: "1h" }));
  app.get("*", (_req, res) => { res.set("Cache-Control", "no-cache"); res.sendFile(path.join(dist, "index.html")); });
} else {
  // Development: Vite runs inside this server, so the site and the API share one port.
  const { createServer } = await import("vite");
  // Own HMR port so another Vite project running on this machine (default 24678) can't hijack live reload.
  const vite = await createServer({ root, server: { middlewareMode: true, hmr: { port: Number(process.env.HMR_PORT) || 24690 } }, appType: "spa" });
  app.use(vite.middlewares);
}

app.listen(config.port, () => {
  console.log(`Dexoryn Labs ${config.prod ? "(production)" : "(development)"} → http://localhost:${config.port}`);
  if (config.devPayments) console.log("  NowPayments key not set: checkout runs in dev mode (simulated payments).");
});
