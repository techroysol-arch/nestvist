import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// Default to the static site even when partial credentials are present.
const app = process.env.NESVIST_MODE === "app";
if (app) {
  for (const key of ["NESVIST_PG_URL","VITE_SUPABASE_URL","VITE_SUPABASE_PUBLISHABLE_KEY"]) {
    if (!process.env[key]) throw new Error("Missing " + key + " in app mode");
  }
}
execFileSync("npm", ["run", app ? "build" : "build:landing"], {stdio:"inherit"});

// Distinguish a static deployment from the full app even when assets are unchanged.
const revision = process.env.VERCEL_GIT_COMMIT_SHA;
if (revision && /^[a-f0-9]{40}$/i.test(revision)) {
  writeFileSync("dist/version.json", JSON.stringify({
    revision: revision.slice(0, 12),
    mode: app ? "app" : "landing",
  }));
}
