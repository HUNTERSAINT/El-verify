import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard } from "@/lib/security";
import { refundSmsPoolRental } from "@/lib/smspool";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;
  const actor = await getCurrentUser();
  if (!actor || actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  let body: { reason?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 200) : "";
  if (reason.length < 4) return NextResponse.json({ error: "A refund reason is required." }, { status: 400 });
  const rental = await prisma.rental.findUnique({ where: { id } });
  if (!rental || !rental.providerOrderId) return NextResponse.json({ error: "Supplier rental reference not found." }, { status: 404 });
  if (["CANCELLED", "FAILED", "EXPIRED"].includes(rental.status)) return NextResponse.json({ error: "This rental is already closed." }, { status: 409 });
  const key = `rental-refund:${rental.id}`;
  if (await prisma.walletTransaction.findUnique({ where: { idempotencyKey: key } })) return NextResponse.json({ error: "This rental has already been refunded." }, { status: 409 });
  let providerResult;
  try { providerResult = await refundSmsPoolRental(rental.providerOrderId); }
  catch { return NextResponse.json({ error: "Could not confirm supplier rental refund. No customer credit was issued." }, { status: 502 }); }
  if (providerResult.success !== 1) return NextResponse.json({ error: providerResult.message || "Supplier declined this rental refund. No customer credit was issued." }, { status: 409 });
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.walletTransaction.findUnique({ where: { idempotencyKey: key } });
    if (existing) return { refunded: false };
    const wallet = await tx.wallet.findUnique({ where: { userId_currency: { userId: rental.userId, currency: rental.currency } } });
    if (!wallet) throw new Error("Customer wallet not found.");
    await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: rental.price } } });
    await tx.walletTransaction.create({ data: {
      userId: rental.userId, walletId: wallet.id, type: "REFUND", status: "COMPLETED",
      amount: rental.price, currency: rental.currency, reference: `ELV-RENT-REF-${rental.id}`,
      idempotencyKey: key, description: `Admin rental refund · ${reason}`,
      metadata: { rentalId: rental.id, actorId: actor.id, supplierConfirmed: true, reason },
    } });
    await tx.rental.update({ where: { id }, data: { status: "CANCELLED" } });
    await tx.auditLog.create({ data: { actorId: actor.id, action: "RENTAL_REFUNDED", targetType: "Rental", targetId: id, metadata: { reason } } });
    return { refunded: true };
  });
  return NextResponse.json({ ok: true, ...result });
}
