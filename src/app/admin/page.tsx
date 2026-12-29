import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminPage() {
  await requireAdmin();
  const [users, activations, rentals, payments, tickets, providers] = await Promise.all([
    prisma.user.count(), prisma.activation.count(), prisma.rental.count(), prisma.paymentIntent.count(),
    prisma.supportTicket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.provider.findMany({ select: { id: true, name: true, code: true, isEnabled: true, updatedAt: true }, orderBy: { name: "asc" } }),
  ]);
  const stats = [{label:"Customers",value:users},{label:"Activations",value:activations},{label:"Rentals",value:rentals},{label:"Payment records",value:payments},{label:"Open support tickets",value:tickets}];
  return <main className="min-h-screen bg-[#f4f3ee]"><header className="border-b border-[#dedfd8] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><Link href="/" className="text-xl font-bold">el-verify.</Link><span className="text-xs font-bold uppercase tracking-widest text-[#315b49]">Administration</span></div></header><div className="mx-auto max-w-6xl px-5 py-10"><p className="text-xs font-bold uppercase tracking-widest text-[#718071]">Operations overview</p><h1 className="mt-2 text-3xl font-semibold">Admin workspace</h1><p className="mt-2 text-sm text-slate-500">Monitor platform activity and integration readiness.</p><section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{stats.map((item)=><article key={item.label} className="rounded-2xl border border-[#e0e2dc] bg-white p-5"><p className="text-xs text-slate-500">{item.label}</p><p className="mt-3 text-3xl font-semibold">{item.value}</p></article>)}</section><section className="mt-6 rounded-2xl border border-[#e0e2dc] bg-white p-5"><div className="flex items-center justify-between"><h2 className="font-semibold">Number suppliers</h2><span className="text-xs text-slate-400">{providers.length} configured</span></div>{providers.length ? providers.map(p=><div key={p.id} className="flex justify-between border-t border-slate-100 py-4 text-sm"><div><b>{p.name}</b><p className="text-xs text-slate-400">{p.code}</p></div><span className="text-xs font-semibold">{p.isEnabled ? "Enabled" : "Disabled"}</span></div>) : <p className="py-8 text-sm text-slate-400">No supplier adapters configured.</p>}</section><div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><b>Sales are locked.</b> {providers.filter(p=>p.isEnabled).length} suppliers enabled. Live purchasing remains disabled in application code until supplier adapter verification and payment webhook validation are completed.</div></div></main>;
}
