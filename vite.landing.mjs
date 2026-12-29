import { metadata } from "./server/web.mjs";

export function launchPage() {
  const origin = new URL(process.env.SITE_URL || "https://nestvist.vercel.app");
  return {
    name: "nesvist-landing",
    apply: "build",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return metadata(
          html.replace("/src/main.tsx", "/src/launch-entry.jsx"),
          {
            protocol: origin.protocol.slice(0, -1),
            headers: { host: origin.host },
          },
        );
      },
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source:
          "User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: " +
          origin.origin +
          "/sitemap.xml\n",
      });
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source:
          '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
          origin.origin +
          "/</loc></url></urlset>",
      });
    },
  };
}
