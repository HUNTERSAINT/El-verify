import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/money";

export default async function WalletPage() {
  const user = await requireUser();
  const [wallets, entries] = await Promise.all([
    prisma.wallet.findMany({ where: { userId: user.id }, orderBy: { currency: "asc" } }),
    prisma.walletTransaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return <main className="min-h-screen bg-[#f4f3ee]"><header className="border-b border-[#dedfd8] bg-white px-5 py-4"><div className="mx-auto flex max-w-5xl justify-between"><Link href="/dashboard" className="font-bold">← Workspace</Link><span className="text-sm text-slate-500">Wallet</span></div></header><div className="mx-auto max-w-5xl px-5 py-10"><h1 className="text-3xl font-semibold">Your wallets</h1><p className="mt-2 text-sm text-slate-500">Balances are held separately by currency. No exchange is applied automatically.</p><div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{wallets.map(w=><article key={w.id} className="rounded-2xl border border-[#e0e2dc] bg-white p-5"><p className="text-xs text-slate-500">{w.currency} balance</p><p className="mt-3 text-2xl font-semibold">{formatMoney(w.balance.toString(),w.currency)}</p></article>)}</div><section className="mt-6 rounded-2xl border border-[#e0e2dc] bg-white p-6"><h2 className="font-semibold">Add funds</h2><p className="mt-2 text-sm leading-6 text-slate-500">Deposits are temporarily disabled. El-verify will enable NGN and international payment methods only after gateway accounts, signed webhooks, reconciliation and refund handling have been tested.</p><button disabled className="mt-4 cursor-not-allowed rounded-xl bg-slate-200 px-5 py-3 text-sm font-bold text-slate-500">Deposits not available yet</button></section><section className="mt-6 rounded-2xl border border-[#e0e2dc] bg-white p-6"><h2 className="font-semibold">Transaction history</h2>{entries.length ? <div className="mt-3 divide-y divide-slate-100">{entries.map(e=><div key={e.id} className="flex flex-wrap justify-between gap-3 py-4 text-sm"><div><b>{e.description || e.type}</b><p className="mt-1 text-xs text-slate-400">{e.reference} · {e.createdAt.toLocaleString()}</p></div><div className="text-right"><b>{formatMoney(e.amount.toString(),e.currency)}</b><p className="mt-1 text-xs text-slate-400">{e.status}</p></div></div>)}</div> : <p className="py-10 text-center text-sm text-slate-400">No wallet transactions yet.</p>}</section></div></main>;
}
