import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SupportActions from "./support-actions";

export default async function AdminSupportPage() {
  await requireAdmin();
  const tickets = await prisma.supportTicket.findMany({ include: { user: { select: { email: true, displayName: true } } }, orderBy: { createdAt: "desc" }, take: 100 });
  return <main className="min-h-screen bg-[#f4f3ee]"><header className="border-b border-[#dedfd8] bg-white px-5 py-4"><div className="mx-auto flex max-w-6xl justify-between"><Link href="/admin" className="font-bold">← Admin</Link><span className="text-xs font-bold uppercase tracking-widest text-[#315b49]">Support</span></div></header><div className="mx-auto max-w-6xl px-5 py-10"><h1 className="text-3xl font-semibold">Customer support</h1><p className="mt-2 text-sm text-slate-500">Latest 100 customer requests. Support-team role access is limited to this queue.</p><div className="mt-7 grid gap-3">{tickets.map(t=><article key={t.id} className="rounded-2xl border border-[#e0e2dc] bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold">{t.subject}</h2><p className="mt-1 text-xs text-slate-500">{t.user.displayName || "Customer"} · {t.user.email}</p></div><span className="text-xs font-bold uppercase text-[#315b49]">{t.status}</span></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{t.message}</p><p className="mt-3 text-[10px] text-slate-400">{t.createdAt.toLocaleString()}</p><SupportActions id={t.id} status={t.status}/></article>)}{!tickets.length && <div className="rounded-2xl border border-[#e0e2dc] bg-white p-10 text-center text-sm text-slate-400">No support requests yet.</div>}</div></div></main>;
}
