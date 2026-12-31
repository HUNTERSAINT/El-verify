"use client";
import { useState } from "react";
export default function RefundRental({id,status,unconfirmed}:{id:string;status:string;unconfirmed:boolean}) {
 const [reason,setReason]=useState("");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function refund(){if(unconfirmed&&!window.confirm("The supplier never confirmed this rental. Have you checked SMSPool? If it charged you, claim that refund there. Credit the customer now?"))return;setBusy(true);setMessage("");try{const r=await fetch(`/api/admin/rentals/${id}/refund`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reason})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Refund failed");setMessage("Customer wallet credited.");window.location.reload();}catch(e){setMessage(e instanceof Error?e.message:"Refund failed");}finally{setBusy(false);}}
 if(["CANCELLED","FAILED","EXPIRED"].includes(status))return null;
 return <div className="mt-2 flex min-w-[220px] flex-col gap-2"><input value={reason} onChange={e=>setReason(e.target.value)} placeholder="Refund reason" className="rounded border px-2 py-2 text-xs"/><button disabled={busy||reason.trim().length<4} onClick={()=>void refund()} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">{unconfirmed?"Refund unconfirmed rental":"Request supplier rental refund"}</button>{message&&<span className="text-xs text-slate-500">{message}</span>}</div>;
}
