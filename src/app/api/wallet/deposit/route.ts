import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard, rateLimit } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limit = await rateLimit(`paystack-deposit:${user.id}`, 5, 60 * 60 * 1000);
  if (!limit.allowed) return NextResponse.json({ error: "Too many deposit attempts. Try again later." }, { status: 429 });

  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Paystack is not configured yet." }, { status: 503 });

  let body: { amount?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const amount = typeof body.amount === "number" ? body.amount : Number(body.amount);
  if (!Number.isFinite(amount) || !Number.isInteger(amount * 100) || amount < 100 || amount > 5_000_000) {
    return NextResponse.json({ error: "Enter an amount from ₦100 to ₦5,000,000." }, { status: 400 });
  }

  const reference = `ELV-${randomUUID()}`;
  const amountKobo = Math.round(amount * 100);
  await prisma.paymentIntent.create({
    data: {
      userId: user.id,
      provider: "PAYSTACK",
      reference,
      providerReference: reference,
      amount: amount.toFixed(2),
      currency: "NGN",
      metadata: { purpose: "wallet_funding", brand: "El-verify" },
    },
  });

  try {
    // Paystack must receive the public site URL, never Railway's internal host.
    // APP_URL is the canonical override; Origin is safe here because sameOriginGuard
    // has already validated it against the externally forwarded host.
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    const publicOrigin = process.env.APP_URL || request.headers.get("origin") ||
      (forwardedHost ? `${forwardedProto}://${forwardedHost}` : "https://el-verify-web-production.up.railway.app");
    const origin = new URL(publicOrigin).origin;
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email,
        amount: amountKobo,
        currency: "NGN",
        reference,
        callback_url: `${origin}/dashboard/wallet/result?reference=${encodeURIComponent(reference)}`,
        metadata: { userId: user.id, purpose: "wallet_funding", brand: "El-verify" },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json();
    if (!response.ok || result?.status !== true || typeof result?.data?.authorization_url !== "string") {
      await prisma.paymentIntent.update({ where: { reference }, data: { status: "FAILED" } });
      return NextResponse.json({ error: "Paystack could not start this payment. Please try again." }, { status: 502 });
    }
    await prisma.paymentIntent.update({
      where: { reference },
      data: { checkoutUrl: result.data.authorization_url, providerReference: result.data.reference || reference },
    });
    return NextResponse.json({ authorizationUrl: result.data.authorization_url, reference });
  } catch {
    await prisma.paymentIntent.update({ where: { reference }, data: { status: "FAILED" } }).catch(() => undefined);
    return NextResponse.json({ error: "Payment service is temporarily unavailable." }, { status: 502 });
  }
}
