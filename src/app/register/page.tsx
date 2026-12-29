import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return <main className="grid min-h-screen place-items-center bg-[#f4f3ee] px-5 py-12"><div className="w-full max-w-md rounded-3xl border border-[#e0e2dc] bg-white p-8 shadow-xl shadow-slate-900/5"><Link href="/" className="text-xl font-bold tracking-tight">el-verify<span className="text-[#315b49]">.</span></Link><p className="mt-10 text-xs font-bold uppercase tracking-[.18em] text-[#718071]">Get started</p><h1 className="mt-2 text-3xl font-semibold">Create your account.</h1><p className="mt-2 text-sm leading-6 text-slate-500">One workspace for your number services, wallet balances and order records.</p><AuthForm mode="register"/><p className="mt-7 text-center text-[11px] text-slate-400">By creating an account, you agree to use the service lawfully and follow supplier terms.</p></div></main>;
}
