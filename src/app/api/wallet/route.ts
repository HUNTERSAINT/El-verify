import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/money";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const wallets = await prisma.wallet.findMany({ where: { userId: user.id }, orderBy: { currency: "asc" } });
  const transactions = await prisma.walletTransaction.findMany({
    where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30,
    select: { id: true, type: true, status: true, amount: true, currency: true, reference: true, description: true, createdAt: true },
  });
  return NextResponse.json({
    wallets: wallets.map((wallet) => ({ ...wallet, balance: wallet.balance.toString(), formatted: formatMoney(wallet.balance.toString(), wallet.currency) })),
    transactions: transactions.map((entry) => ({ ...entry, amount: entry.amount.toString(), createdAt: entry.createdAt.toISOString() })),
  });
}
