"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Clock3, Copy, LoaderCircle, RefreshCw, Smartphone, Wifi } from "lucide-react";

type Message = { id: string; body: string; sender: string | null; receivedAt: string };
type NumberOrder = { id: string; phoneNumber: string | null; status: string; price: string; currency: string; createdAt: string; expiresAt?: string | null; startsAt?: string | null; endsAt?: string | null; country: { name: string }; service: { name: string }; messages: Message[] };
type Props = { initialActivations: NumberOrder[]; initialRentals: NumberOrder[] };

export default function NumbersClient({ initialActivations, initialRentals }: Props) {
  const [activations, setActivations] = useState(initialActivations);
  const [rentals, setRentals] = useState(initialRentals);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState("");

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const [a, r] = await Promise.all([
        Promise.all(activations.filter(x => ["ACTIVE", "PENDING"].includes(x.status)).map(async item => {
          const response = await fetch(`/api/orders/activation/${item.id}/check`, { cache: "no-store" });
          if (!response.ok) return item;
          const data = await response.json();
          return { ...item, ...data.activation, price: String(data.activation?.price ?? item.price), country: data.activation?.country ?? item.country, service: data.activation?.service ?? item.service, messages: data.messages ?? item.messages };
        })),
        Promise.all(rentals.filter(x => ["ACTIVE", "PENDING"].includes(x.status)).map(async item => {
          const response = await fetch(`/api/orders/rental/${item.id}/messages`, { cache: "no-store" });
          if (!response.ok) return item;
          const data = await response.json();
          return { ...item, ...data.rental, price: String(data.rental?.price ?? item.price), country: data.rental?.country ?? item.country, service: data.rental?.service ?? item.service, messages: data.messages ?? item.messages };
        })),
      ]);
      setActivations(previous => previous.map(item => a.find(next => next.id === item.id) ?? item));
      setRentals(previous => previous.map(item => r.find(next => next.id === item.id) ?? item));
    } finally {
      setRefreshing(false);
    }
  }, [activations, rentals]);

  useEffect(() => {
    const timer = window.setInterval(() => { void refresh(); }, 20000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  async function copy(text: string, id: string) {
    try { await navigator.clipboard.writeText(text); setCopied(id); window.setTimeout(() => setCopied(""), 1500); } catch {}
  }

  function OrderCard({ item, rental }: { item: NumberOrder; rental: boolean }) {
    const messages = item.messages || [];
    return <article className="rounded-2xl border border-[#e0e2dc] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#718071]"><Smartphone size={14}/>{rental ? "Long-term rental" : "One-time activation"}</div><h3 className="mt-2 text-lg font-semibold">{item.service.name} · {item.country.name}</h3><p className="mt-1 text-xs text-slate-400">Ordered {new Date(item.createdAt).toLocaleString()}</p></div><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${item.status === "ACTIVE" ? "bg-[#edf4ed] text-[#315b49]" : item.status === "COMPLETED" ? "bg-blue-50 text-blue-700" : item.status === "PENDING" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{item.status}</span></div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f4f6f1] p-4"><div><div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Your number</div><div className="mt-1 text-xl font-semibold tabular-nums">{item.phoneNumber || "Awaiting supplier confirmation"}</div></div>{item.phoneNumber && <button onClick={() => void copy(item.phoneNumber!, item.id)} className="inline-flex items-center gap-2 rounded-lg border border-[#d5ddd4] bg-white px-3 py-2 text-xs font-bold text-[#315b49]">{copied === item.id ? <Check size={14}/> : <Copy size={14}/>} {copied === item.id ? "Copied" : "Copy number"}</button>}</div>
      <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500"><span>Paid: {new Intl.NumberFormat("en-NG", { style: "currency", currency: item.currency || "NGN" }).format(Number(item.price))}</span>{rental && item.endsAt ? <span>Expires: {new Date(item.endsAt).toLocaleString()}</span> : !rental && item.expiresAt ? <span><Clock3 size={12} className="mr-1 inline"/>Time limit: {new Date(item.expiresAt).toLocaleTimeString()}</span> : null}</div>
      <div className="mt-5 border-t border-slate-100 pt-4"><div className="flex items-center justify-between"><h4 className="text-sm font-semibold">Incoming messages</h4><span className="text-[11px] text-slate-400">{messages.length} received</span></div>{messages.length ? <div className="mt-3 space-y-2">{messages.map(message => <div key={message.id} className="rounded-xl border border-[#e5e8e2] p-3"><div className="flex justify-between gap-3 text-[11px] text-slate-400"><span>{message.sender || "SMS"}</span><span>{new Date(message.receivedAt).toLocaleString()}</span></div><div className="mt-2 break-words text-sm font-medium text-[#24382d]">{message.body}</div><button onClick={() => void copy(message.body, message.id)} className="mt-2 text-xs font-semibold text-[#315b49]">Copy message</button></div>)}</div> : <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#f7f8f5] p-3 text-xs text-slate-500"><Wifi size={14}/> Waiting for an SMS. This page checks automatically every few seconds.</div>}</div>
    </article>;
  }

  return <div className="mt-7">
    <div className="mb-4 flex items-center justify-between"><p className="text-xs text-slate-500">Active orders refresh automatically every 20 seconds.</p><button onClick={() => void refresh()} disabled={refreshing} className="inline-flex items-center gap-2 rounded-lg border border-[#d5ddd4] bg-white px-3 py-2 text-xs font-semibold text-[#315b49]">{refreshing ? <LoaderCircle size={14} className="animate-spin"/> : <RefreshCw size={14}/>} Refresh now</button></div>
    <section><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">One-time activations</h2><span className="text-xs text-slate-400">{activations.length} orders</span></div>{activations.length ? <div className="grid gap-4 md:grid-cols-2">{activations.map(item => <OrderCard key={item.id} item={item} rental={false}/>)}</div> : <div className="rounded-2xl border border-dashed border-[#cfd7ce] p-8 text-center text-sm text-slate-500">No activations yet. Choose a service to buy your first number.</div>}</section>
    <section className="mt-8"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Long-term rentals</h2><span className="text-xs text-slate-400">{rentals.length} rentals</span></div>{rentals.length ? <div className="grid gap-4 md:grid-cols-2">{rentals.map(item => <OrderCard key={item.id} item={item} rental/>)}</div> : <div className="rounded-2xl border border-dashed border-[#cfd7ce] p-8 text-center text-sm text-slate-500">No rentals yet. Choose a rental term from the marketplace.</div>}</section>
  </div>;
}
