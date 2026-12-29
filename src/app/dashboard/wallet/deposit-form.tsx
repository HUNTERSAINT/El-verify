"use client";

import { useEffect, useState } from "react";

export default function DepositForm() {
  const [amount, setAmount] = useState("1000");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("reference");
    if (!reference) return;
    let cancelled = false;
    fetch(`/api/wallet/verify?reference=${encodeURIComponent(reference)}`, { cache: "no-store" })
      .then(async (response) => ({ ok: response.ok, data: await response.json() }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        setMessage(ok && data.status === "paid"
          ? "Payment confirmed. Your NGN wallet has been credited."
          : data.status === "pending"
            ? "Payment is not confirmed yet. Your balance will update after Paystack confirms it."
            : data.error || "We could not confirm this payment yet.");
        window.history.replaceState({}, "", "/dashboard/wallet");
      })
      .catch(() => { if (!cancelled) setMessage("We could not verify this payment right now. Refresh your wallet shortly."); });
    return () => { cancelled = true; };
  }, []);

  async function startPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/wallet/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount) }),
      });
      const data = await response.json();
      if (!response.ok || !data.authorizationUrl) throw new Error(data.error || "Could not start payment.");
      window.location.assign(data.authorizationUrl);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start payment.");
      setBusy(false);
    }
  }

  return <div className="mt-4">
    <form onSubmit={startPayment} className="flex flex-col gap-3 sm:flex-row">
      <label className="flex-1">
        <span className="mb-2 block text-xs font-medium text-slate-500">Amount in NGN</span>
        <input inputMode="decimal" type="number" min="100" max="5000000" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} className="w-full rounded-xl border border-[#dfe2da] bg-white px-4 py-3 outline-none focus:border-[#315b45]" />
      </label>
      <button disabled={busy} className="self-end rounded-xl bg-[#214b38] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Connecting to Paystack…" : "Continue to Paystack"}</button>
    </form>
    {message && <p role="status" className="mt-3 text-sm text-slate-600">{message}</p>}
    <p className="mt-3 text-xs leading-5 text-slate-400">Secure checkout powered by Paystack. Your wallet is credited only after server-side payment verification.</p>
  </div>;
}
