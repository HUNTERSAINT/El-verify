import Link from "next/link";
import { requirePlatformAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import RefundActivation from "./refund-activation";
import RefundRental from "./refund-rental";

export default async function AdminOrdersPage() {
  await requirePlatformAdmin();
  const [activations, rentals] = await Promise.all([
    prisma.activation.findMany({ include: { user: { select: { email: true } }, country: true, service: true }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.rental.findMany({ include: { user: { select: { email: true } }, country: true, service: true }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return <main className="min-h-screen bg-[#f4f3ee]"><header className="border-b border-[#dedfd8] bg-white px-5 py-4"><div className="mx-auto flex max-w-6xl justify-between"><Link href="/admin" className="font-bold">← Admin</Link><span className="text-xs font-bold uppercase tracking-widest text-[#315b49]">Orders</span></div></header><div className="mx-auto max-w-6xl px-5 py-10"><h1 className="text-3xl font-semibold">Order operations</h1><p className="mt-2 text-sm text-slate-500">Activation and rental records, newest first.</p><section className="mt-7 rounded-2xl border border-[#e0e2dc] bg-white p-5"><h2 className="font-semibold">SMS activations</h2>{activations.length ? activations.map(o=><div key={o.id} className="flex flex-wrap justify-between gap-3 border-t border-slate-100 py-4 text-sm"><div><b>{o.service.name} · {o.country.name}</b><p className="mt-1 text-xs text-slate-500">{o.user.email} · {o.phoneNumber || "Number pending"}</p></div><div><span className="text-xs font-semibold">{o.status} · {o.price.toString()} {o.currency}</span><RefundActivation id={o.id} status={o.status}/></div></div>) : <p className="py-8 text-sm text-slate-400">No activation orders recorded.</p>}</section><section className="mt-5 rounded-2xl border border-[#e0e2dc] bg-white p-5"><h2 className="font-semibold">Number rentals</h2>{rentals.length ? rentals.map(o=><div key={o.id} className="flex flex-wrap justify-between gap-3 border-t border-slate-100 py-4 text-sm"><div><b>{o.service.name} · {o.country.name}</b><p className="mt-1 text-xs text-slate-500">{o.user.email} · {o.phoneNumber || "Number pending"}</p></div><div><span className="text-xs font-semibold">{o.status} · {o.price.toString()} {o.currency}</span><RefundRental id={o.id} status={o.status} unconfirmed={!o.providerOrderId}/></div></div>) : <p className="py-8 text-sm text-slate-400">No rental orders recorded.</p>}</section></div></main>;
}
