import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",

  cacheOnFrontEndNav: false,
  aggressiveFrontEndNavCaching: false,

  reloadOnOnline: false,

  // Keep the service worker out of local dev only. CI builds are production
  // builds and must include the PWA assets for deployment.
  disable: process.env.NODE_ENV === "development",

  fallbacks: {
    document: "/offline",
  },

  workboxOptions: {
    disableDevLogs: true,
    runtimeCaching: [
      // Only cache explicitly public, read-only API responses. Authenticated
      // routes such as /api/me, /api/favorites, collections and submissions
      // must never be written to a shared browser cache.
      {
        urlPattern: ({ url, request }) =>
          request.method === "GET" &&
          (url.pathname === "/api/search" ||
            url.pathname === "/api/stats/about"),
        handler: "NetworkFirst",
        options: {
          cacheName: "public-api",
          networkTimeoutSeconds: 5,
          cacheableResponse: { statuses: [0, 200] },
          expiration: { maxEntries: 30, maxAgeSeconds: 60 * 5 },
        },
      },
    ],
  },
});

const nextConfig: NextConfig = {
  output: "standalone",
  productionBrowserSourceMaps: false,

  // Security headers for all pages + long-lived caching for static assets
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
      { key: "X-DNS-Prefetch-Control", value: "on" },
      {
        key: "Content-Security-Policy",
        value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.vercel.app https://*.stack-auth.com https://js.stripe.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob: https://*.googlesyndication.com https://*.google.com https://*.gstatic.com; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://*.vercel.app https://*.googlesyndication.com https://*.google.com https://*.neon.tech https://*.stack-auth.com https://api.stack-auth.com https://api1.stack-auth.com https://api2.stack-auth.com https://r.stack-auth.com https://ik.imagekit.io https://*.imagekit.io; frame-src 'self' https://js.stripe.com https://drive.google.com https://docs.google.com https://*.google.com https://*.officeapps.live.com https://ik.imagekit.io https://*.imagekit.io; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      },
    ];
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/logo.webp",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/logo-64.webp",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/favicon.:ext(ico|svg)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/og.webp",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/manifest.json",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=3600",
          },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
    ];
  },

  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "date-fns"],
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "github.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "drive.google.com",
      },
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
      },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400,
  },

  poweredByHeader: false,
  reactStrictMode: true,
};

export default withPWA(nextConfig);
