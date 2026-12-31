import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  checkOriginHeaders,
  isAllowedOrigin,
  normalizeOrigin,
} from "@/lib/originRules";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const PRIVATE_ROUTE_PREFIXES = [
  "/api/favorites",
  "/api/me",
  "/api/collections",
  "/api/upload-auth",
  "/api/public-links",
  "/api/audit-logs",
  "/api/reports",
  "/api/admin",
  "/api/resource-requests",
  "/api/cron",
];

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "X-XSS-Protection": "1; mode=block",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  // CSP aligned with next.config.ts – allow Stack Auth, Stripe, Drive framing
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.vercel.app https://*.stack-auth.com https://js.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://*.vercel.app https://*.neon.tech https://*.stack-auth.com https://api.stack-auth.com https://api1.stack-auth.com https://api2.stack-auth.com https://r.stack-auth.com https://ik.imagekit.io https://*.imagekit.io; frame-src 'self' https://js.stripe.com https://drive.google.com https://docs.google.com https://*.google.com https://*.officeapps.live.com https://ik.imagekit.io https://*.imagekit.io; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

function applySecurityHeaders(response: NextResponse) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(name, value);
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only apply to API routes
  if (!pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  const origin = request.headers.get("origin");
  const normalizedOrigin = normalizeOrigin(origin);
  const originAllowed = !!normalizedOrigin && isAllowedOrigin(origin);

  // Handle preflight OPTIONS
  if (request.method === "OPTIONS") {
    const optionsResponse = new NextResponse(null, { status: 204 });
    applySecurityHeaders(optionsResponse);
    optionsResponse.headers.set(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    );
    optionsResponse.headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization, X-Requested-With, X-CSRF-Token"
    );
    optionsResponse.headers.set("Access-Control-Max-Age", "86400");
    optionsResponse.headers.set("Access-Control-Allow-Credentials", "true");
    if (originAllowed && normalizedOrigin) {
      optionsResponse.headers.set("Access-Control-Allow-Origin", normalizedOrigin);
      optionsResponse.headers.set("Vary", "Origin");
    }
    return optionsResponse;
  }

  // Reject browser cross-site mutations at the edge before route handlers run.
  if (!SAFE_METHODS.has(request.method)) {
    const originReason = checkOriginHeaders(request.headers);
    if (originReason && originReason === "cross-site request rejected") {
      const rejected = NextResponse.json(
        { error: "CSRF validation failed: cross-site request rejected" },
        { status: 403 }
      );
      applySecurityHeaders(rejected);
      return rejected;
    }
  }

  const response = NextResponse.next();
  applySecurityHeaders(response);

  const isPrivateRoute = PRIVATE_ROUTE_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isMutation = !SAFE_METHODS.has(request.method);

  if (isPrivateRoute || isMutation) {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, private"
    );
    response.headers.set("Pragma", "no-cache");
  }

  // CORS headers - only if allowed origin after normalization
  if (originAllowed && normalizedOrigin) {
    response.headers.set("Access-Control-Allow-Origin", normalizedOrigin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Vary", "Origin");
  }

  return response;
}

export const config = {
  matcher: "/api/:path*",
};
