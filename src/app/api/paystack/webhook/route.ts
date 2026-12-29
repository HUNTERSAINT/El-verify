import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { creditPaystackPayment } from "@/lib/paystack-credit";

export const runtime = "nodejs";

function safeEqualHex(expected: string, supplied: string) {
  if (!/^[a-f0-9]{128}$/i.test(supplied)) return false;
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(supplied, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

function verifySignature(raw: string, request: Request) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const legacy = request.headers.get("x-paystack-signature");
  if (secretKey && legacy) {
    const expected = createHmac("sha512", secretKey).update(raw).digest("hex");
    if (safeEqualHex(expected, legacy)) return true;
  }

  const signingSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
  const modern = request.headers.get("paystack-signature");
  if (signingSecret && modern) {
    const parts = modern.split(",");
    const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
    const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3).split(":").pop() || "");
    const seconds = Number(timestamp);
    if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) return false;
    const expected = createHmac("sha512", signingSecret).update(`${timestamp}.${raw}`).digest("hex");
    if (signatures.some((signature) => safeEqualHex(expected, signature))) return true;
  }
  return false;
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifySignature(raw, request)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }
  let event: any;
  try { event = JSON.parse(raw); } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
  if (event?.event !== "charge.success") return NextResponse.json({ received: true });

  const data = event?.data;
  if (!data || typeof data.reference !== "string" || data.currency !== "NGN" ||
      !Number.isSafeInteger(data.amount) || data.status !== "success" ||
      typeof data.customer?.email !== "string") {
    return NextResponse.json({ error: "Invalid payment details." }, { status: 400 });
  }

  try {
    const result = await creditPaystackPayment({
      reference: data.reference,
      amountKobo: data.amount,
      currency: data.currency,
      email: data.customer.email,
      paidAt: data.paid_at,
    });
    if (result.reason === "amount_mismatch" || result.reason === "customer_mismatch") {
      return NextResponse.json({ error: "Payment details do not match the pending order." }, { status: 400 });
    }
    return NextResponse.json({ received: true, credited: result.credited });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
