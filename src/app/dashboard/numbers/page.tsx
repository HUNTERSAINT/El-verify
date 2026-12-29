import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import NumbersClient from "./numbers-client";

export default async function NumbersPage() {
  const user = await requireUser();
  const [activations, rentals] = await Promise.all([
    prisma.activation.findMany({ where: { userId: user.id }, include: { country: true, service: true, messages: { orderBy: { receivedAt: "desc" }, take: 5 } }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.rental.findMany({ where: { userId: user.id }, include: { country: true, service: true, messages: { orderBy: { receivedAt: "desc" }, take: 10 } }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);
  const serialise = (item: any) => ({
    ...item,
    price: item.price.toString(),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    expiresAt: item.expiresAt?.toISOString() || null,
    startsAt: item.startsAt?.toISOString() || null,
    endsAt: item.endsAt?.toISOString() || null,
    messages: item.messages.map((m: any) => ({ ...m, receivedAt: m.receivedAt.toISOString() })),
  });
  return <main className="min-h-screen bg-[#f4f3ee] text-[#1b2922]">
    <header className="border-b border-[#dedfd8] bg-white px-5 py-4"><div className="mx-auto flex max-w-6xl justify-between"><Link href="/dashboard" className="font-semibold">← Workspace</Link><Link href="/#marketplace" className="rounded-lg bg-[#315b49] px-4 py-2 text-sm font-semibold text-white">Find another number</Link></div></header>
    <div className="mx-auto max-w-6xl px-5 py-9"><div className="text-xs font-bold uppercase tracking-[.18em] text-[#718071]">Your number desk</div><h1 className="mt-2 text-3xl font-semibold">Numbers & messages</h1><p className="mt-2 text-sm text-slate-500">Your one-time activations, longer rentals and incoming SMS in one place.</p>
      <NumbersClient initialActivations={activations.map(serialise)} initialRentals={rentals.map(serialise)}/>
    </div>
  </main>;
}
