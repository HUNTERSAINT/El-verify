"use client";
import { useState } from "react";
export default function RefundActivation({id,status}:{id:string;status:string}) {
 const [reason,setReason]=useState("");const [confirm,setConfirm]=useState(false);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function refund(){setBusy(true);setMessage("");try{const r=await fetch(`/api/admin/activations/${id}/refund`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reason,confirmNoSupplierOrder:confirm})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Refund failed");setMessage(d.already?"Already refunded.":"Refunded.");window.location.reload();}catch(e){setMessage(e instanceof Error?e.message:"Refund failed");}finally{setBusy(false);}}
 if(["CANCELLED","FAILED","EXPIRED"].includes(status))return null;
 return <div className="mt-2 flex min-w-[220px] flex-col gap-2"><input value={reason} onChange={e=>setReason(e.target.value)} placeholder="Refund reason" className="rounded border px-2 py-2 text-xs"/>{status==="PENDING"&&<label className="flex items-center gap-2 text-[11px] text-slate-500"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> I confirmed no supplier order exists</label>}<button disabled={busy||reason.trim().length<4||(status==="PENDING"&&!confirm)} onClick={()=>void refund()} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Refund activation</button>{message&&<span className="text-xs text-slate-500">{message}</span>}</div>;
}
