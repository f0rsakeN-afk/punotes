import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getUploadAuthParams } from "@imagekit/next/server";
import { getSessionIdentity } from "@/lib/auth";
import { rateLimiters } from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";

const UPLOAD_AUTH_TTL_SECONDS = 10 * 60; // short-lived signature

const NO_STORE = { "Cache-Control": "private, no-store" };

function rateLimitResponse(remaining: number, reset: number) {
  return NextResponse.json(
    { error: ERROR_MESSAGES.RATE_LIMITED },
    {
      status: 429,
      headers: {
        ...NO_STORE,
        "X-RateLimit-Remaining": String(remaining),
        "X-RateLimit-Reset": String(reset),
        "Retry-After": String(Math.max(1, Math.ceil((reset - Date.now()) / 1000))),
      },
    }
  );
}

export async function GET(req: NextRequest) {
  try {
    const ipLimit = await rateLimiters.upload(req);
    if (!ipLimit.success) {
      return rateLimitResponse(ipLimit.remaining, ipLimit.reset);
    }

    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401, headers: NO_STORE }
      );
    }
    if (session.blocked) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.FORBIDDEN },
        { status: 403, headers: NO_STORE }
      );
    }

    const userLimit = await rateLimiters.uploadUser(session.stackUser.id);
    if (!userLimit.success) {
      return rateLimitResponse(userLimit.remaining, userLimit.reset);
    }

    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;
    if (!privateKey || !publicKey || !urlEndpoint) {
      console.error("[upload-auth] ImageKit env vars missing");
      return NextResponse.json(
        { error: "Uploads are not configured" },
        { status: 503, headers: NO_STORE }
      );
    }

    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now() / 1000) + UPLOAD_AUTH_TTL_SECONDS;
    const { signature } = getUploadAuthParams({
      token,
      expire,
      privateKey,
      publicKey,
    });

    return NextResponse.json(
      {
        token,
        expire,
        signature,
        publicKey,
        // ImageKit client upload needs the endpoint to build the URL.
        urlEndpoint,
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    console.error("Auth params error:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500, headers: NO_STORE }
    );
  }
}
