"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Something went wrong.");
      router.replace(result.redirectTo || "/dashboard"); router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to continue.");
    } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="mt-8 grid gap-4">
    {mode === "register" && <label className="grid gap-2 text-xs font-semibold text-slate-600">Full name<input name="name" autoComplete="name" required maxLength={80} className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#315b49]" placeholder="Your name"/></label>}
    <label className="grid gap-2 text-xs font-semibold text-slate-600">Email address<input name="email" type="email" autoComplete="email" required className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#315b49]" placeholder="you@example.com"/></label>
    <label className="grid gap-2 text-xs font-semibold text-slate-600">Password<input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={10} maxLength={128} required className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#315b49]" placeholder="At least 10 characters"/></label>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}
    <button disabled={busy} className="mt-2 rounded-xl bg-[#315b49] px-5 py-3.5 text-sm font-bold text-white disabled:opacity-60">{busy ? "Please wait…" : mode === "login" ? "Sign in securely" : "Create account"}</button>
    <p className="text-center text-xs text-slate-500">{mode === "login" ? "New to El-verify?" : "Already have an account?"} <Link className="font-bold text-[#315b49]" href={mode === "login" ? "/register" : "/login"}>{mode === "login" ? "Create an account" : "Sign in"}</Link></p>
  </form>;
}
