import { prisma } from "@/lib/prisma";

type PaystackCreditInput = {
  reference: string;
  amountKobo: number;
  currency: string;
  email: string;
  paidAt?: string | null;
};

/** Atomically marks a pending intent paid and credits its wallet exactly once. */
export async function creditPaystackPayment(input: PaystackCreditInput) {
  return prisma.$transaction(async (tx) => {
    const intent = await tx.paymentIntent.findUnique({ where: { reference: input.reference } });
    if (!intent || intent.provider !== "PAYSTACK" || intent.currency !== input.currency) {
      return { credited: false, reason: "payment_not_found_or_currency_mismatch" as const };
    }
    const expectedKobo = Math.round(Number(intent.amount) * 100);
    if (expectedKobo !== input.amountKobo) {
      return { credited: false, reason: "amount_mismatch" as const };
    }
    const user = await tx.user.findUnique({ where: { id: intent.userId }, select: { email: true } });
    if (!user || user.email.toLowerCase() !== input.email.toLowerCase()) {
      return { credited: false, reason: "customer_mismatch" as const };
    }
    if (intent.status === "PAID") return { credited: false, reason: "already_credited" as const };

    const claim = await tx.paymentIntent.updateMany({
      where: { id: intent.id, status: "PENDING" },
      data: { status: "PAID", paidAt: input.paidAt ? new Date(input.paidAt) : new Date() },
    });
    if (claim.count !== 1) return { credited: false, reason: "already_processed" as const };

    const wallet = await tx.wallet.upsert({
      where: { userId_currency: { userId: intent.userId, currency: intent.currency } },
      create: { userId: intent.userId, currency: intent.currency, balance: intent.amount },
      update: { balance: { increment: intent.amount } },
    });
    await tx.walletTransaction.create({
      data: {
        userId: intent.userId,
        walletId: wallet.id,
        type: "DEPOSIT",
        status: "COMPLETED",
        amount: intent.amount,
        currency: intent.currency,
        reference: input.reference,
        idempotencyKey: `paystack:${input.reference}`,
        description: "Wallet funding via Paystack",
        metadata: { provider: "PAYSTACK" },
      },
    });
    return { credited: true, reason: "credited" as const };
  });
}
