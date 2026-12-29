import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Reject cross-site browser mutations; requests without Origin remain usable for trusted server clients. */
export function sameOriginGuard(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  } else if (fetchSite === "cross-site") {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  return null;
}

/** PostgreSQL-backed fixed-window limiter. Hash keys so raw IP addresses and emails are not stored. */
export async function rateLimit(key: string, limit: number, windowMs: number) {
  const bucketKey = createHash("sha256").update(key).digest("hex");
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const bucket = await prisma.rateLimitBucket.upsert({
    where: { key: bucketKey },
    create: { key: bucketKey, count: 1, resetAt },
    update: { count: { increment: 1 } },
  });
  if (bucket.resetAt <= now) {
    const reset = await prisma.rateLimitBucket.updateMany({
      where: { key: bucketKey, resetAt: { lte: now } },
      data: { count: 1, resetAt },
    });
    if (reset.count > 0) return { allowed: true, remaining: limit - 1 };
    const latest = await prisma.rateLimitBucket.findUnique({ where: { key: bucketKey } });
    return { allowed: (latest?.count ?? limit + 1) <= limit, remaining: Math.max(0, limit - (latest?.count ?? limit + 1)) };
  }
  return { allowed: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count) };
}

export function clientAddress(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}
