import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { creditPaystackPayment } from "@/lib/paystack-credit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const reference = new URL(request.url).searchParams.get("reference");
  if (!reference || reference.length > 100) return NextResponse.json({ error: "Invalid reference." }, { status: 400 });
  const intent = await prisma.paymentIntent.findFirst({ where: { reference, userId: user.id, provider: "PAYSTACK" } });
  if (!intent) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  if (intent.status === "PAID") return NextResponse.json({ status: "paid" });
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Payment verification is not configured." }, { status: 503 });

  try {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const result = await response.json();
    const data = result?.data;
    if (!response.ok || result?.status !== true) return NextResponse.json({ error: "Could not verify payment yet." }, { status: 502 });
    if (data?.status !== "success") return NextResponse.json({ status: data?.status || "pending" });
    if (data.currency !== "NGN" || !Number.isSafeInteger(data.amount)) {
      return NextResponse.json({ error: "Payment amount or currency mismatch." }, { status: 400 });
    }
    const credit = await creditPaystackPayment({
      reference,
      amountKobo: data.amount,
      currency: data.currency,
      email: data.customer?.email || "",
      paidAt: data.paid_at,
    });
    if (credit.reason === "amount_mismatch" || credit.reason === "customer_mismatch") {
      return NextResponse.json({ error: "Payment verification did not match this order." }, { status: 400 });
    }
    return NextResponse.json({ status: credit.credited || credit.reason === "already_credited" || credit.reason === "already_processed" ? "paid" : "pending" });
  } catch {
    return NextResponse.json({ error: "Payment verification is temporarily unavailable." }, { status: 502 });
  }
}
