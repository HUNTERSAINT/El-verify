"use client";
import { useState } from "react";

export default function UserActions({ user }: { user: { id: string; isActive: boolean } }) {
  const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
  const [amount,setAmount]=useState(""); const [reason,setReason]=useState("");
  async function act(body: Record<string, unknown>) {
    setBusy(true); setMessage("");
    try { const r=await fetch(`/api/admin/users/${user.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); const d=await r.json(); if(!r.ok) throw new Error(d.error||"Action failed"); setMessage("Saved."); if(body.action==="ban"||body.action==="unban") window.location.reload(); }
    catch(e){setMessage(e instanceof Error?e.message:"Action failed");} finally{setBusy(false);}
  }
  return <div className="flex min-w-[220px] flex-col gap-2">
    <button disabled={busy} onClick={()=>void act({action:user.isActive?"ban":"unban"})} className="rounded-lg border px-3 py-2 text-xs font-semibold">{user.isActive?"Ban account":"Unban account"}</button>
    <div className="flex gap-2"><input value={amount} onChange={e=>setAmount(e.target.value)} placeholder="+/- NGN" type="number" step="0.01" className="w-24 rounded border px-2 py-2 text-xs"/><input value={reason} onChange={e=>setReason(e.target.value)} placeholder="Reason" className="min-w-0 flex-1 rounded border px-2 py-2 text-xs"/></div>
    <button disabled={busy||!amount||!reason.trim()} onClick={()=>void act({action:"adjust_wallet",currency:"NGN",amount:Number(amount),reason})} className="rounded-lg bg-[#315b49] px-3 py-2 text-xs font-semibold text-white">Adjust NGN wallet</button>
    {message&&<span className="text-xs text-slate-500">{message}</span>}
  </div>;
}
