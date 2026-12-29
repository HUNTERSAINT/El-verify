import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard } from "@/lib/security";
import { cancelSmsPoolNumber, checkSmsPoolNumber } from "@/lib/smspool";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;
  const actor = await getCurrentUser();
  if (!actor || actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  let body: { reason?: string; confirmNoSupplierOrder?: boolean };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 200) : "";
  if (reason.length < 4) return NextResponse.json({ error: "A refund reason is required." }, { status: 400 });
  const activation = await prisma.activation.findUnique({ where: { id } });
  if (!activation) return NextResponse.json({ error: "Activation not found." }, { status: 404 });
  if (["CANCELLED", "FAILED", "EXPIRED"].includes(activation.status)) return NextResponse.json({ error: "This order is already closed." }, { status: 409 });
  if (activation.providerOrderId) {
    try {
      const status = await checkSmsPoolNumber(activation.providerOrderId);
      if (status.status !== 6) {
        const cancelled = await cancelSmsPoolNumber(activation.providerOrderId);
        if (cancelled.success !== 1) return NextResponse.json({ error: "Supplier has not confirmed cancellation. No refund was issued." }, { status: 409 });
      }
    } catch {
      return NextResponse.json({ error: "Could not confirm supplier cancellation. No refund was issued." }, { status: 502 });
    }
  } else if (body.confirmNoSupplierOrder !== true) {
    return NextResponse.json({ error: "This order has no supplier reference. Confirm that no supplier order exists before refunding it." }, { status: 409 });
  }
  const key = `activation-refund:${activation.id}`;
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.walletTransaction.findUnique({ where: { idempotencyKey: key } });
    if (existing) return { refunded: false, already: true };
    const wallet = await tx.wallet.findUnique({ where: { userId_currency: { userId: activation.userId, currency: activation.currency } } });
    if (!wallet) throw new Error("Wallet not found.");
    await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: activation.price } } });
    await tx.walletTransaction.updateMany({ where: { reference: `ELV-ACT-${activation.id}`, status: { in: ["PENDING", "COMPLETED"] } }, data: { status: "REVERSED" } });
    await tx.walletTransaction.create({ data: {
      userId: activation.userId, walletId: wallet.id, type: "REFUND", status: "COMPLETED",
      amount: activation.price, currency: activation.currency, reference: `ELV-ADMIN-REF-${activation.id}`,
      idempotencyKey: key, description: `Admin refund · ${reason}`, metadata: { activationId: activation.id, actorId: actor.id, reason },
    } });
    await tx.activation.update({ where: { id }, data: { status: "CANCELLED" } });
    await tx.auditLog.create({ data: { actorId: actor.id, action: "ACTIVATION_REFUNDED", targetType: "Activation", targetId: id, metadata: { reason } } });
    return { refunded: true, already: false };
  });
  return NextResponse.json({ ok: true, ...result });
}
