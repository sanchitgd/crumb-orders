import type { NextConfig } from "next";

// The browser only ever talks to this Next.js app. Calls to /api/* are passed on to the
// Spring Boot API, so there is no CORS setup in the browser and the API URL stays private.
const apiUrl = process.env.API_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: __dirname, // this folder, not a parent folder that happens to have a lockfile
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
