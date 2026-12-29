// The public build has no dependency on authentication or a database.
const app = process.env.NESVIST_MODE === "app";
if (
  app &&
  (!process.env.NESVIST_PG_URL ||
    !process.env.VITE_SUPABASE_URL ||
    !process.env.VITE_SUPABASE_PUBLISHABLE_KEY)
)
  throw new Error(
    "Set the Supabase connection and public client variables before enabling app mode.",
  );
const origin = process.env.NESVIST_API_ORIGIN?.trim();
if (
  origin &&
  (!origin.startsWith("https://") ||
    new URL(origin).origin !== origin ||
    origin === process.env.SITE_URL ||
    origin === "https://" + process.env.VERCEL_URL)
) {
  throw new Error(
    "Set NESVIST_API_ORIGIN to the separate HTTPS backend origin without a path or trailing slash.",
  );
}
export const config = {
  buildCommand: origin || app ? "npm run build" : "npm run build:landing",
  outputDirectory: "dist",
  headers: [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Cross-Origin-Opener-Policy",
          value: "same-origin-allow-popups",
        },
      ],
    },
  ],
  rewrites: origin
    ? [
        { source: "/api/:path*", destination: origin + "/api/:path*" },
        { source: "/robots.txt", destination: origin + "/robots.txt" },
        { source: "/sitemap.xml", destination: origin + "/sitemap.xml" },
      ]
    : [],
};
