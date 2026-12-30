import express from "express";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const missing = readFileSync(
  new URL("../public/404.html", import.meta.url),
  "utf8",
);
export function siteOrigin(req) {
  const configured = process.env.SITE_URL;
  const host = req.headers.host || "localhost";
  const url = new URL(configured || (req.protocol || "http") + "://" + host);
  if (
    !/^[a-z0-9.\-:[\]]+$/i.test(url.host) ||
    !/^https?:$/.test(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw Error("Invalid SITE_URL");
  return url.origin;
}
export function metadata(html, req) {
  const url = siteOrigin(req) + "/";
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "NESVIST",
    url,
    inLanguage: "en",
    publisher: {
      "@type": "Organization",
      name: "NESVIST",
      url,
      logo: url + "nesvist.svg",
    },
  };
  return html.replace(
    "</head>",
    `<link rel="canonical" href="${url}"/>
    <meta property="og:url" content="${url}"/>
    <meta property="og:image" content="${url}social.png"/>
    <meta name="twitter:image" content="${url}social.png"/>
    <script type="application/ld+json">${JSON.stringify(schema)}</script></head>`,
  );
}
export function headers(req, res, next) {
  const project = process.env.VITE_SUPABASE_URL || "";
  const authOrigin = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(project)
    ? " " + new URL(project).origin
    : "";
  res.removeHeader("X-Powered-By");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  if (req.secure)
    res.setHeader("Strict-Transport-Security", "max-age=31536000");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' https://accounts.google.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: blob: https://*.googleusercontent.com; connect-src 'self' https://accounts.google.com" + authOrigin + "; frame-src https://accounts.google.com https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  );
  next();
}
export function discovery(req, res, next) {
  const path = req.url.split("?")[0];
  if (path === "/index.html") {
    res.writeHead(301, { Location: "/" });
    return res.end();
  }
  if (path === "/robots.txt") {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end(
      "User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: " +
        siteOrigin(req) +
        "/sitemap.xml\n",
    );
  }
  if (path === "/sitemap.xml") {
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    return res.end(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${siteOrigin(req)}/</loc></url></urlset>`,
    );
  }
  if (path === "/404.html") return notFound(req, res);
  next();
}
export function notFound(req, res) {
  res.writeHead(404, {
    "Content-Type": "text/html; charset=utf-8",
    "X-Robots-Tag": "noindex",
    "Cache-Control": "no-store",
  });
  res.end(missing);
}
export function productionApp(
  api,
  html = readFileSync(dist + "index.html", "utf8"),
) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", "loopback");
  app.use(headers, discovery);
  app.use("/api", api);
  app.get("/", (req, res) =>
    res.set("Cache-Control", "no-cache").send(metadata(html, req)),
  );
  app.use(
    express.static(dist, { index: false, redirect: false, dotfiles: "ignore" }),
  );
  app.use(notFound);
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    res.status(err.status === 400 ? 400 : 500).send("Request failed");
  });
  return app;
}
