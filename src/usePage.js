import { authTitles, authMode } from "./authRoutes";
import { sessionHeaders } from "./cloud";
import { useEffect } from "react";
const title = document.title;
export function usePage(hash, nav, ready) {
  const page = nav.findIndex((t) => hash === "#" + encodeURIComponent(t));
  const landing = ["", "#welcome", "#how"].includes(hash);
  const mode = authMode(hash);
  const route = mode
    ? authTitles[mode]
    : landing
      ? "Homepage"
      : hash === "#matches"
        ? "Matches"
        : nav[page] || "Not found";
  useEffect(() => {
    document.title = landing ? title : route + " | NESVIST";
    document.querySelector('meta[name="robots"]').content = landing
      ? "index,follow,max-image-preview:large"
      : "noindex,nofollow";
    if (
      !ready ||
      route === "Not found" ||
      page === 15 ||
      navigator.doNotTrack === "1" ||
      navigator.globalPrivacyControl
    )
      return;
    const area = mode
      ? "Account"
      : landing
        ? "Homepage"
        : page === 0
          ? "Dashboard"
          : page < 6 || page === 18
            ? "Discovery"
            : page === 9 || page === 16
              ? "Assistant"
              : page < 10
                ? "Applications"
                : "Account";
    try {
      const now = Date.now();
      const start =
        now - Number(sessionStorage.getItem("nv-last-view")) >= 1800000;
      sessionStorage.setItem("nv-last-view", String(now));
      sessionHeaders()
        .then((headers) =>
          fetch("/api/visit", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...headers },
            body: JSON.stringify({ page: area, start }),
            keepalive: true,
          }),
        )
        .catch(() => {});
    } catch {
      /* Skip tracking when browser storage is unavailable. */
    }
  }, [ready, route, landing, page, mode]);
  return { page, landing, missing: route === "Not found" };
}
