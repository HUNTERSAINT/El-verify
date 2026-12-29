"use client";
import { useState } from "react";
export default function SupportActions({id,status}:{id:string;status:string}) {
 const [reply,setReply]=useState(""); const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
 async function act(action:"reply"|"close"|"reopen") {
  setBusy(true);setMessage("");
  try {const r=await fetch(`/api/admin/support/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,reply})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not update ticket");setMessage("Updated.");window.location.reload();}
  catch(e){setMessage(e instanceof Error?e.message:"Could not update ticket");}finally{setBusy(false);}
 }
 return <div className="mt-4 border-t pt-4"><textarea value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a reply to the customer…" rows={3} className="w-full rounded-lg border p-3 text-sm"/><div className="mt-2 flex flex-wrap gap-2"><button disabled={busy||reply.trim().length<2} onClick={()=>void act("reply")} className="rounded-lg bg-[#315b49] px-4 py-2 text-xs font-semibold text-white">Send reply</button><button disabled={busy||status==="CLOSED"} onClick={()=>void act("close")} className="rounded-lg border px-4 py-2 text-xs font-semibold">Close ticket</button>{status==="CLOSED"&&<button disabled={busy} onClick={()=>void act("reopen")} className="rounded-lg border px-4 py-2 text-xs font-semibold">Reopen</button>}</div>{message&&<p className="mt-2 text-xs text-slate-500">{message}</p>}</div>;
}
