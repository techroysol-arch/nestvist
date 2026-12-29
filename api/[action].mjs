import express from "express";
import { headers } from "../server/web.mjs";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(headers);
if (
  process.env.NESVIST_MODE === "app" &&
  process.env.NESVIST_PG_URL &&
  process.env.VITE_SUPABASE_URL &&
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY
) {
  const { default: api } = await import("../api.mjs");
  app.use("/api", api);
} else {
  app.use((_req, res) =>
    res.status(503).json({ error: "Accounts are not available yet." }),
  );
}
export default app;
