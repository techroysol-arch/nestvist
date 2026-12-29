import { execFileSync } from "node:child_process";

// Default to the static site even when partial credentials are present.
const app = process.env.NESVIST_MODE === "app";
if (app) {
  for (const key of ["NESVIST_PG_URL","VITE_SUPABASE_URL","VITE_SUPABASE_PUBLISHABLE_KEY"]) {
    if (!process.env[key]) throw new Error("Missing " + key + " in app mode");
  }
}
execFileSync("npm", ["run", app ? "build" : "build:landing"], {stdio:"inherit"});
