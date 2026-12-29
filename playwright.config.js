import { existsSync } from "node:fs";
const executablePath =
  process.env.HOME +
  "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell";
export default {
  testMatch: "check.spec.js",
  use: { launchOptions: existsSync(executablePath) ? { executablePath } : {} },
};
