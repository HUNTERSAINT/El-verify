import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/security";
import { cancelSmsPoolNumber, checkSmsPoolNumber } from "@/lib/smspool";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function refundActivation(activationId: string, userId: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const activation = await tx.activation.findFirst({ where: { id: activationId, userId } });
    if (!activation || ["CANCELLED", "FAILED", "EXPIRED"].includes(activation.status)) return false;
    const key = `activation-refund:${activation.id}`;
    const already = await tx.walletTransaction.findUnique({ where: { idempotencyKey: key } });
    if (already) return false;
    const wallet = await tx.wallet.findUnique({ where: { userId_currency: { userId, currency: activation.currency } } });
    if (!wallet) throw new Error("Wallet not found for activation refund.");
    const amount = activation.price;
    await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: amount } } });
    await tx.walletTransaction.updateMany({ where: { reference: `ELV-ACT-${activation.id}`, status: "COMPLETED" }, data: { status: "REVERSED" } });
    await tx.walletTransaction.create({ data: {
      userId, walletId: wallet.id, type: "REFUND", status: "COMPLETED", amount, currency: activation.currency,
      reference: `ELV-REF-${activation.id}`, idempotencyKey: key, description: `Refund · ${reason}`, metadata: { activationId, reason },
    } });
    await tx.activation.update({ where: { id: activation.id }, data: { status: "CANCELLED" } });
    return true;
  });
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view this number." }, { status: 401 });
  const limit = await rateLimit(`activation-check:${user.id}`, 240, 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Please wait before checking again." }, { status: 429 });
  const { id } = await context.params;
  const activation = await prisma.activation.findFirst({ where: { id, userId: user.id }, include: { country: true, service: true } });
  if (!activation) return NextResponse.json({ error: "Number order not found." }, { status: 404 });
  if (!activation.providerOrderId) return NextResponse.json({ activation, status: "pending" });
  if (activation.status === "COMPLETED") {
    const messages = await prisma.smsMessage.findMany({ where: { activationId: activation.id }, orderBy: { receivedAt: "desc" } });
    return NextResponse.json({ activation, status: "completed", messages });
  }
  if (["CANCELLED", "FAILED", "EXPIRED"].includes(activation.status)) return NextResponse.json({ activation, status: "cancelled" });

  try {
    const result = await checkSmsPoolNumber(activation.providerOrderId);
    if (result.status === 3 && (result.sms || result.full_sms)) {
      const body = String(result.full_sms || result.sms);
      const previous = await prisma.smsMessage.findFirst({ where: { activationId: activation.id, body } });
      if (!previous) await prisma.smsMessage.create({ data: { activationId: activation.id, body, sender: "SMS" } });
      const updated = await prisma.activation.update({ where: { id: activation.id }, data: { status: "COMPLETED" }, include: { country: true, service: true } });
      const messages = await prisma.smsMessage.findMany({ where: { activationId: activation.id }, orderBy: { receivedAt: "desc" } });
      return NextResponse.json({ activation: updated, status: "completed", messages });
    }
    if (result.status === 6) {
      await refundActivation(activation.id, user.id, "Supplier did not deliver an SMS");
      const updated = await prisma.activation.findUnique({ where: { id: activation.id }, include: { country: true, service: true } });
      return NextResponse.json({ activation: updated, status: "refunded", message: "No code arrived. Your wallet has been refunded." });
    }
    const expired = (result.time_left !== undefined && Number(result.time_left) <= 0) ||
      (result.expiration !== undefined && Number(result.expiration) * 1000 <= Date.now());
    if (expired && result.status !== 3) {
      const cancelled = await cancelSmsPoolNumber(activation.providerOrderId);
      if (cancelled.success === 1) {
        await refundActivation(activation.id, user.id, "Expired without an SMS");
        const updated = await prisma.activation.findUnique({ where: { id: activation.id }, include: { country: true, service: true } });
        return NextResponse.json({ activation: updated, status: "refunded", message: "The number expired without a code. Your wallet has been refunded." });
      }
    }
    return NextResponse.json({ activation, status: "pending", timeLeft: Math.max(0, Number(result.time_left ?? 0)) });
  } catch (cause) {
    console.error("Activation status check failed", cause);
    return NextResponse.json({ error: "Could not refresh this number right now. Try again shortly." }, { status: 502 });
  }
}
