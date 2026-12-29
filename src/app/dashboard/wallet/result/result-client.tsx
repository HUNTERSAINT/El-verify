"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type ResultState = "checking" | "paid" | "pending" | "error";

export default function WalletPaymentResult({ reference }: { reference: string }) {
  const [state, setState] = useState<ResultState>("checking");
  const [message, setMessage] = useState("Confirming your payment securely with Paystack.");

  async function verify() {
    if (!reference) {
      setState("error");
      setMessage("We couldn't find a payment reference. Please check your wallet history.");
      return;
    }
    setState("checking");
    setMessage("Confirming your payment securely with Paystack.");
    try {
      const response = await fetch(`/api/wallet/verify?reference=${encodeURIComponent(reference)}`, { cache: "no-store" });
      const data = await response.json();
      if (response.ok && data.status === "paid") {
        setState("paid");
        setMessage("Your payment has been confirmed and your NGN wallet has been credited.");
      } else if (data.status === "pending") {
        setState("pending");
        setMessage("Paystack has not confirmed this payment yet. Your wallet will update automatically once confirmation arrives.");
      } else {
        setState("error");
        setMessage(data.error || "We couldn't confirm this payment. You can safely retry verification.");
      }
    } catch {
      setState("error");
      setMessage("We couldn't reach the payment verification service. Please try again in a moment.");
    }
  }

  useEffect(() => { void verify(); }, [reference]);

  const success = state === "paid";
  const pending = state === "pending";
  return (
    <main className="grid min-h-screen place-items-center bg-[#f4f3ee] px-5 py-12">
      <section className="w-full max-w-lg rounded-[2rem] border border-[#e0e2dc] bg-white p-8 text-center shadow-xl shadow-slate-900/5 sm:p-10">
        <Link href="/" className="text-xl font-bold tracking-tight text-[#183d2d]">el-verify<span className="text-[#8ba56c]">.</span></Link>
        <div className={`mx-auto mt-10 grid h-20 w-20 place-items-center rounded-full ${success ? "bg-emerald-50 text-emerald-700" : pending ? "bg-amber-50 text-amber-700" : state === "checking" ? "bg-[#eef2eb] text-[#315b45]" : "bg-rose-50 text-rose-700"}`}>
          {state === "checking" ? <span className="h-8 w-8 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <span className="text-3xl font-semibold">{success ? "✓" : pending ? "…" : "!"}</span>}
        </div>
        <p className="mt-7 text-xs font-bold uppercase tracking-[.2em] text-[#718071]">Wallet payment</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#172b22]">
          {success ? "Payment successful" : pending ? "Payment processing" : state === "checking" ? "Verifying payment" : "Payment not confirmed"}
        </h1>
        <p role="status" className="mx-auto mt-4 max-w-sm text-sm leading-7 text-slate-500">{message}</p>
        <div className="mt-7 rounded-2xl bg-[#f7f8f5] px-4 py-3 text-left">
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Payment reference</p>
          <p className="mt-1 break-all font-mono text-xs text-slate-600">{reference || "Not available"}</p>
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {(state === "error" || pending) && <button onClick={() => void verify()} className="flex-1 rounded-xl border border-[#dce2d9] px-5 py-3 text-sm font-semibold text-[#214b38]">Check payment again</button>}
          <Link href="/dashboard/wallet" className="flex-1 rounded-xl bg-[#214b38] px-5 py-3 text-sm font-bold text-white">Go to my wallet</Link>
        </div>
        <p className="mt-7 text-xs text-slate-400">El-verify · Secure payments powered by Paystack</p>
      </section>
    </main>
  );
}
