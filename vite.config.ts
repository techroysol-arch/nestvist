// @ts-expect-error JavaScript build plugin
import { launchPage } from "./vite.landing.mjs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// @ts-expect-error Shared HTTP handlers are JavaScript
import { discovery, metadata, notFound, productionApp } from "./server/web.mjs";
export default defineConfig(({ mode }) => ({
  appType: "mpa",
  plugins: [
    react(),
    (mode === "landing" ||
      (process.env.VERCEL &&
        process.env.NESVIST_MODE !== "app")) &&
      launchPage(),
    {
      name: "nesvist",
      async configureServer(server) {
        // @ts-expect-error JavaScript server module
        const { default: api } = await import("./api.mjs");
        server.middlewares.use(discovery);
        server.middlewares.use("/api", api);
        server.middlewares.use((req, res, next) => {
          if (
            !["/", "/terms.html", "/privacy.html"].includes(req.url?.split("?")[0] ?? "") &&
            req.headers.accept?.includes("text/html")
          )
            return notFound(req, res);
          next();
        });
      },
      async configurePreviewServer(server) {
        // @ts-expect-error JavaScript server module
        const { default: api } = await import("./api.mjs");
        server.middlewares.use(productionApp(api));
      },
      transformIndexHtml(html, context) {
        return context.server
          ? metadata(html, {
              headers: {
                host:
                  context.server.resolvedUrls?.local[0]?.split("/")[2] ||
                  "localhost:5173",
              },
            })
          : html;
      },
    },
  ],
}));
