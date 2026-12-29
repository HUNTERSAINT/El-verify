import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SupportForm } from "@/components/support-form";

export default async function SupportPage() {
  const user = await requireUser();
  const tickets = await prisma.supportTicket.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 });
  return <main className="min-h-screen bg-[#f4f3ee]"><header className="border-b border-[#dedfd8] bg-white px-5 py-4"><div className="mx-auto flex max-w-5xl justify-between"><Link href="/dashboard" className="font-bold">← Workspace</Link><span className="text-sm text-slate-500">Help centre</span></div></header><div className="mx-auto grid max-w-5xl gap-6 px-5 py-10 lg:grid-cols-2"><section className="rounded-2xl border border-[#e0e2dc] bg-white p-6"><h1 className="text-2xl font-semibold">Contact support</h1><p className="mt-2 text-sm text-slate-500">Send a request to the El-verify team. Do not include passwords or payment card details.</p><SupportForm/></section><section className="rounded-2xl border border-[#e0e2dc] bg-white p-6"><h2 className="text-xl font-semibold">Your requests</h2>{tickets.length ? tickets.map(t=><article key={t.id} className="border-b border-slate-100 py-4"><div className="flex justify-between gap-3"><b className="text-sm">{t.subject}</b><span className="text-[10px] font-bold uppercase text-[#315b49]">{t.status}</span></div><p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-500">{t.message}</p><p className="mt-2 text-[10px] text-slate-400">{t.createdAt.toLocaleString()}</p></article>) : <p className="py-10 text-center text-sm text-slate-400">No support requests yet.</p>}</section></div></main>;
}
