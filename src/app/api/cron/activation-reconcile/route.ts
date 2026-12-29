import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cancelSmsPoolNumber, checkSmsPoolNumber } from "@/lib/smspool";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const now = new Date();
  const expired = await prisma.activation.findMany({
    where: { status: { in: ["ACTIVE", "PENDING"] }, providerOrderId: { not: null }, expiresAt: { lte: now } },
    orderBy: { expiresAt: "asc" }, take: 100,
  });
  let refunded = 0;
  let checked = 0;
  for (const activation of expired) {
    if (!activation.providerOrderId) continue;
    checked++;
    try {
      const state = await checkSmsPoolNumber(activation.providerOrderId);
      // SMSPool status 6 means the activation completed (SMS received). Never refund it.
      if (state.status === 6) {
        await prisma.activation.updateMany({
          where: { id: activation.id, status: { in: ["ACTIVE", "PENDING"] } },
          data: { status: "COMPLETED" },
        });
        continue;
      }
      // Fail closed on an unknown/malformed supplier response. Only refund after
      // SMSPool explicitly reports a non-completed state and confirms cancellation.
      if (typeof state.status !== "number") continue;
      const cancelled = await cancelSmsPoolNumber(activation.providerOrderId);
      if (cancelled.success !== 1) continue;
      const done = await prisma.$transaction(async (tx) => {
        const key = `activation-refund:${activation.id}`;
        if (await tx.walletTransaction.findUnique({ where: { idempotencyKey: key } })) return false;
        const current = await tx.activation.findUnique({ where: { id: activation.id } });
        if (!current || ["CANCELLED", "FAILED", "EXPIRED", "COMPLETED"].includes(current.status)) return false;
        const wallet = await tx.wallet.findUnique({ where: { userId_currency: { userId: current.userId, currency: current.currency } } });
        if (!wallet) return false;
        await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: current.price } } });
        await tx.walletTransaction.updateMany({ where: { reference: `ELV-ACT-${current.id}`, status: { in: ["PENDING", "COMPLETED"] } }, data: { status: "REVERSED" } });
        await tx.walletTransaction.create({ data: {
          userId: current.userId, walletId: wallet.id, type: "REFUND", status: "COMPLETED",
          amount: current.price, currency: current.currency, reference: `ELV-REF-${current.id}`,
          idempotencyKey: key, description: "Automatic refund · activation expired without SMS",
          metadata: { activationId: current.id, source: "scheduled_reconciliation" },
        } });
        await tx.activation.update({ where: { id: current.id }, data: { status: "CANCELLED" } });
        return true;
      });
      if (done) refunded++;
    } catch (error) {
      console.error("Activation reconciliation failed", activation.id, error);
    }
  }
  return NextResponse.json({ ok: true, checked, refunded, at: now.toISOString() });
}
