"use client";
import { FormEvent, useState } from "react";

export function SupportForm() {
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subject, message }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send request.");
      setSubject(""); setMessage(""); setNotice("Your support request has been submitted.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to send request."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="mt-5 grid gap-4">
    <label className="grid gap-2 text-xs font-semibold text-slate-600">Subject<input value={subject} onChange={e=>setSubject(e.target.value)} minLength={4} maxLength={120} required className="rounded-xl border border-slate-200 px-4 py-3 text-sm"/></label>
    <label className="grid gap-2 text-xs font-semibold text-slate-600">How can we help?<textarea value={message} onChange={e=>setMessage(e.target.value)} minLength={10} maxLength={5000} required rows={6} className="rounded-xl border border-slate-200 px-4 py-3 text-sm"/></label>
    {notice && <p role="status" className="rounded-xl bg-[#eef1e9] p-3 text-xs text-[#315b49]">{notice}</p>}
    <button disabled={busy} className="rounded-xl bg-[#315b49] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? "Submitting…" : "Submit support request"}</button>
  </form>;
}
