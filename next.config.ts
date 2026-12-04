import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    /**
     * Optimised images are served with this browser max-age, so a returning
     * visitor reuses them instead of sending another Vercel CDN request.
     */
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "gapcastle.test",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/**",
      },
    ],
  },
  /**
   * The service worker must never be cached by the browser or CDN, or a fixed
   * worker would take days to reach phones that already installed the app.
   */
  async headers() {
    /**
     * Files in /public are otherwise sent with max-age=0, so every page view
     * re-requests them and each one counts as a Vercel CDN request.
     */
    const longCache = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];

    return [
      { source: "/icons/:path*", headers: longCache },
      { source: "/:file(logo.png|favicon.ico)", headers: longCache },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
