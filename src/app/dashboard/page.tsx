import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/money";

export default async function DashboardPage() {
  const user = await requireUser();
  const [wallets, activations, rentals, transactions] = await Promise.all([
    prisma.wallet.findMany({ where: { userId: user.id }, orderBy: { currency: "asc" } }),
    prisma.activation.findMany({ where: { userId: user.id }, include: { country: true, service: true }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.rental.findMany({ where: { userId: user.id }, include: { country: true, service: true }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.walletTransaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  return <main className="min-h-screen bg-[#f4f3ee] text-[#171b1a]">
    <header className="border-b border-[#dedfd8] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><Link href="/" className="text-xl font-bold tracking-tight">el-verify<span className="text-[#315b49]">.</span></Link><div className="flex items-center gap-4 text-sm"><span className="hidden text-slate-500 sm:inline">{user.email}</span><form action="/api/auth/logout" method="post"><button className="font-semibold text-[#315b49]">Sign out</button></form></div></div></header>
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#718071]">Customer workspace</p><h1 className="mt-2 text-3xl font-semibold">Welcome{user.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}.</h1><p className="mt-2 text-sm text-slate-500">Your wallet, activations and rentals in one place.</p></div><Link href="/#marketplace" className="rounded-xl bg-[#315b49] px-4 py-3 text-sm font-bold text-white">Find a number ↗</Link></div>
      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{wallets.map((wallet)=><article key={wallet.id} className="rounded-2xl border border-[#e0e2dc] bg-white p-5"><p className="text-xs font-semibold text-slate-500">{wallet.currency} wallet</p><p className="mt-3 text-2xl font-semibold">{formatMoney(wallet.balance.toString(),wallet.currency)}</p><p className="mt-2 text-[11px] text-slate-400">Available balance</p></article>)}</section>
      <div className="mt-8 grid gap-5 lg:grid-cols-2"><section className="rounded-2xl border border-[#e0e2dc] bg-white p-5"><div className="flex items-center justify-between"><h2 className="font-semibold">Recent activations</h2><span className="text-xs text-slate-400">{activations.length} shown</span></div>{activations.length ? activations.map((item)=><div key={item.id} className="flex justify-between border-t border-slate-100 py-4 text-sm"><div><b>{item.service.name}</b><p className="mt-1 text-xs text-slate-500">{item.country.name} · {item.phoneNumber || "Number pending"}</p></div><span className="text-xs font-semibold">{item.status}</span></div>) : <p className="py-10 text-center text-sm text-slate-400">No activations yet.</p>}</section>
      <section className="rounded-2xl border border-[#e0e2dc] bg-white p-5"><div className="flex items-center justify-between"><h2 className="font-semibold">Number rentals</h2><span className="text-xs text-slate-400">{rentals.length} shown</span></div>{rentals.length ? rentals.map((item)=><div key={item.id} className="flex justify-between border-t border-slate-100 py-4 text-sm"><div><b>{item.service.name}</b><p className="mt-1 text-xs text-slate-500">{item.country.name} · {item.phoneNumber || "Number pending"}</p></div><span className="text-xs font-semibold">{item.status}</span></div>) : <p className="py-10 text-center text-sm text-slate-400">No rentals yet.</p>}</section></div>
      <section className="mt-5 rounded-2xl border border-[#e0e2dc] bg-white p-5"><h2 className="font-semibold">Wallet activity</h2>{transactions.length ? <div className="mt-3 divide-y divide-slate-100">{transactions.map((tx)=><div key={tx.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><div><b>{tx.description || tx.type}</b><p className="mt-1 text-xs text-slate-400">{tx.reference} · {tx.createdAt.toLocaleDateString()}</p></div><span className="font-semibold">{formatMoney(tx.amount.toString(),tx.currency)} <small className="text-slate-400">{tx.status}</small></span></div>)}</div> : <p className="py-8 text-center text-sm text-slate-400">Your wallet activity will appear here.</p>}</section>
      <div className="mt-5 rounded-2xl border border-[#e1dfd2] bg-[#ebece4] p-5 text-sm text-[#536153]"><b>Marketplace status:</b> live supplier inventory and payment processing are not connected yet. Your account is ready, but purchases and wallet funding remain unavailable until integrations are verified.</div>
    </div>
  </main>;
}
