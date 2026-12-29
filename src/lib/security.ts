import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Reject cross-site browser mutations; requests without Origin remain usable for trusted server clients. */
export function sameOriginGuard(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (origin) {
    try {
      const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
      const host = forwardedHost || request.headers.get("host") || new URL(request.url).host;
      const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
      const protocol = forwardedProto || new URL(request.url).protocol.replace(":", "");
      const expectedOrigin = new URL(`${protocol}://${host}`).origin;
      if (new URL(origin).origin !== expectedOrigin) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    } catch { return NextResponse.json({ error: "Invalid request origin." }, { status: 403 }); }
  } else if (fetchSite === "cross-site") return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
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
    const reset = await prisma.rateLimitBucket.updateMany({ where: { key: bucketKey, resetAt: { lte: now } }, data: { count: 1, resetAt } });
    if (reset.count > 0) return { allowed: true, remaining: limit - 1 };
    const latest = await prisma.rateLimitBucket.findUnique({ where: { key: bucketKey } });
    return { allowed: (latest?.count ?? limit + 1) <= limit, remaining: Math.max(0, limit - (latest?.count ?? limit + 1)) };
  }
  return { allowed: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count) };
}

/** Use proxy-populated address headers only; x-forwarded-for's first value is user-controllable. */
export function clientAddress(request: Request) {
  const trusted = request.headers.get("cf-connecting-ip") || request.headers.get("x-real-ip");
  if (trusted?.trim()) return trusted.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").map((v) => v.trim()).filter(Boolean);
  return forwarded?.length ? forwarded[forwarded.length - 1] : "unknown";
}
