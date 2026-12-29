import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// @ts-expect-error Shared HTTP handlers are JavaScript
import { discovery, metadata, notFound, productionApp } from "./server/web.mjs";
export default defineConfig({
  appType: "mpa",
  plugins: [
    react(),
    {
      name: "nesvist",
      async configureServer(server) {
        // @ts-expect-error JavaScript server module
        const { default: api } = await import("./api.mjs");
        server.middlewares.use(discovery);
        server.middlewares.use("/api", api);
        server.middlewares.use((req, res, next) => {
          if (
            req.url?.split("?")[0] !== "/" &&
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
});
