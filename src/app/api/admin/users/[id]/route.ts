import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard } from "@/lib/security";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;
  const actor = await getCurrentUser();
  if (!actor || actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  let body: { action?: string; currency?: string; amount?: number; reason?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, isActive: true } });
  if (!target) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
  if (body.action === "ban" || body.action === "unban") {
    if (id === actor.id) return NextResponse.json({ error: "You cannot change your own account status." }, { status: 400 });
    if (target.role === "ADMIN") return NextResponse.json({ error: "Admin accounts cannot be banned from this screen." }, { status: 403 });
    const updated = await prisma.user.update({ where: { id }, data: { isActive: body.action === "unban" } });
    await prisma.auditLog.create({ data: { actorId: actor.id, action: body.action === "ban" ? "USER_BANNED" : "USER_UNBANNED", targetType: "User", targetId: id } });
    return NextResponse.json({ ok: true, isActive: updated.isActive });
  }
  if (body.action === "adjust_wallet") {
    const currency = body.currency === "NGN" ? "NGN" : "";
    const amount = Number(body.amount);
    const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 200) : "";
    if (!currency || !Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 100000000 || !reason) {
      return NextResponse.json({ error: "Provide a valid NGN adjustment amount and reason." }, { status: 400 });
    }
    const reference = `ELV-ADJ-${crypto.randomUUID()}`;
    const result = await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.upsert({
        where: { userId_currency: { userId: id, currency } },
        create: { userId: id, currency, balance: amount > 0 ? amount.toFixed(2) : "0" },
        update: {},
      });
      if (amount < 0) {
        const debit = await tx.wallet.updateMany({ where: { id: wallet.id, balance: { gte: Math.abs(amount).toFixed(2) } }, data: { balance: { decrement: Math.abs(amount).toFixed(2) } } });
        if (debit.count !== 1) throw new Error("INSUFFICIENT_BALANCE");
      } else {
        await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: amount.toFixed(2) } } });
      }
      await tx.walletTransaction.create({ data: {
        userId: id, walletId: wallet.id, type: "ADJUSTMENT", status: "COMPLETED",
        amount: Math.abs(amount).toFixed(2), currency, reference,
        idempotencyKey: `admin-adjustment:${reference}`, description: reason,
        metadata: { actorId: actor.id, signedAmount: amount },
      } });
      await tx.auditLog.create({ data: { actorId: actor.id, action: "WALLET_ADJUSTED", targetType: "User", targetId: id, metadata: { amount, currency, reason, reference } } });
      return tx.wallet.findUnique({ where: { id: wallet.id } });
    }).catch((error) => {
      if (error instanceof Error && error.message === "INSUFFICIENT_BALANCE") return null;
      throw error;
    });
    if (!result) return NextResponse.json({ error: "Wallet balance is too low for this deduction." }, { status: 409 });
    return NextResponse.json({ ok: true, balance: result.balance.toString(), currency });
  }
  return NextResponse.json({ error: "Unknown account action." }, { status: 400 });
}
