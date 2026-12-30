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
  if (!process.env.NESVIST_PG_URL && !process.env.NESVIST_DB)
    console.warn("NESVIST_DB is not set. Data is in a temporary folder.");
  if (!process.env.NESVIST_PG_URL && !process.env.SMTP_URL)
    console.warn("SMTP_URL is not set. New users will not receive codes.");
  if (!process.env.PAYSTACK_SECRET_KEY)
    console.warn("PAYSTACK_SECRET_KEY is not set. Users cannot buy credits.");
  else if (process.env.PAYSTACK_SECRET_KEY.startsWith("sk_test_"))
    console.warn("Paystack is in test mode. Test cards will add credits.");
  if (!aiEnabled())
    console.warn("OPENAI_API_KEY is not set. Weekly discovery is off.");
  schedule();
});
