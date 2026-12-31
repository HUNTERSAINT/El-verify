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
  if (!rental) return NextResponse.json({ error: "Rental not found." }, { status: 404 });
  if (["CANCELLED", "FAILED", "EXPIRED"].includes(rental.status)) return NextResponse.json({ error: "This rental is already closed." }, { status: 409 });
  const key = `rental-refund:${rental.id}`;
  if (await prisma.walletTransaction.findUnique({ where: { idempotencyKey: key } })) return NextResponse.json({ error: "This rental has already been refunded." }, { status: 409 });
  // A timed-out purchase leaves no supplier reference, so there is nothing to refund through the API.
  // The admin checks the SMSPool dashboard first; the wait keeps this clear of a request still in flight.
  const unconfirmed = !rental.providerOrderId;
  if (unconfirmed && (rental.status !== "PENDING" || Date.now() - rental.createdAt.getTime() < 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Only rentals still pending after 10 minutes can be refunded without a supplier reference." }, { status: 409 });
  }
  if (rental.providerOrderId) {
    let providerResult;
    try { providerResult = await refundSmsPoolRental(rental.providerOrderId); }
    catch { return NextResponse.json({ error: "Could not confirm supplier rental refund. No customer credit was issued." }, { status: 502 }); }
    if (providerResult.success !== 1) return NextResponse.json({ error: providerResult.message || "Supplier declined this rental refund. No customer credit was issued." }, { status: 409 });
  }
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.walletTransaction.findUnique({ where: { idempotencyKey: key } });
    if (existing) return { refunded: false };
    // Changing the status first is the lock: the credit happens only if the rental is still as we read it.
    const claim = await tx.rental.updateMany({ where: { id, status: rental.status, providerOrderId: rental.providerOrderId }, data: { status: "CANCELLED" } });
    if (claim.count !== 1) return { refunded: false };
    await tx.walletTransaction.updateMany({ where: { reference: `ELV-RENT-${rental.id}` }, data: { status: "REVERSED" } });
    const wallet = await tx.wallet.findUnique({ where: { userId_currency: { userId: rental.userId, currency: rental.currency } } });
    if (!wallet) throw new Error("Customer wallet not found.");
    await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: rental.price } } });
    await tx.walletTransaction.create({ data: {
      userId: rental.userId, walletId: wallet.id, type: "REFUND", status: "COMPLETED",
      amount: rental.price, currency: rental.currency, reference: `ELV-RENT-REF-${rental.id}`,
      idempotencyKey: key, description: `Admin rental refund · ${reason}`,
      metadata: { rentalId: rental.id, actorId: actor.id, supplierConfirmed: !unconfirmed, reason },
    } });
    await tx.auditLog.create({ data: { actorId: actor.id, action: "RENTAL_REFUNDED", targetType: "Rental", targetId: id, metadata: { reason } } });
    return { refunded: true };
  });
  return NextResponse.json({ ok: true, ...result });
}
