import { productionApp } from "./web.mjs";
import api from "../api.mjs";
import { aiEnabled } from "./ai.mjs";
import { schedule } from "./discover.mjs";
process.env.NODE_ENV = "production";
const app = productionApp(api);
const port = Number(process.env.PORT || 3000),
  host = process.env.HOST || "127.0.0.1";
app.listen(port, host, (error) => {
  if (error) throw error;
  console.log(`NESVIST on http://${host}:${port}`);
  if (!process.env.NESVIST_DB)
    console.warn("NESVIST_DB is not set. Data is in a temporary folder.");
  if (!process.env.SMTP_URL)
    console.warn("SMTP_URL is not set. New users will not receive codes.");
  if (!aiEnabled())
    console.warn("OPENAI_API_KEY is not set. Daily discovery is off.");
  schedule();
});
