import Link from "next/link";
import { ArrowRight, Globe2, ShieldCheck, MessageSquareText, Clock3, Search, ChevronDown, CheckCircle2, Zap, Menu } from "lucide-react";

const countries = [
  { flag: "🇺🇸", name: "United States", code: "+1", availability: "Provider inventory pending" },
  { flag: "🇬🇧", name: "United Kingdom", code: "+44", availability: "Provider inventory pending" },
  { flag: "🇨🇦", name: "Canada", code: "+1", availability: "Provider inventory pending" },
  { flag: "🇳🇬", name: "Nigeria", code: "+234", availability: "Provider inventory pending" },
];

function Brand() {
  return <Link href="/" className="flex items-center gap-2.5" aria-label="El-verify home">
    <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-200">
      <ShieldCheck size={23} strokeWidth={2.3} />
    </span>
    <span className="leading-tight">
      <span className="block text-[21px] font-extrabold tracking-[-1px] text-[#10213d]">El-verify<span className="text-blue-600">.</span></span>
      <span className="block text-[9px] font-bold tracking-[2px] text-slate-400">GLOBAL NUMBER MARKETPLACE</span>
    </span>
  </Link>;
}

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <div className="border-b border-slate-100 bg-[#f7faff] px-5 py-2 text-center text-xs font-medium text-slate-500">
        A smarter way to access global number services <span className="mx-1 text-blue-500">•</span> Built for a connected world
      </div>
      <header className="sticky top-0 z-30 border-b border-slate-100/90 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Brand />
          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <a href="#how-it-works" className="transition hover:text-blue-600">How it works</a>
            <a href="#countries" className="transition hover:text-blue-600">Countries</a>
            <a href="#features" className="transition hover:text-blue-600">Why El-verify</a>
            <a href="#faq" className="transition hover:text-blue-600">Help</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden px-3 py-2 text-sm font-bold text-slate-700 hover:text-blue-600 sm:block">Log in</Link>
            <Link href="/register" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700">Get started <ArrowRight className="ml-1 inline" size={15}/></Link>
            <button className="rounded-lg p-2 text-slate-600 md:hidden" aria-label="Open navigation"><Menu size={21}/></button>
          </div>
        </div>
      </header>

      <section className="relative px-5 pb-20 pt-16 sm:pt-24 lg:px-8 lg:pb-28">
        <div className="pointer-events-none absolute -right-36 top-0 h-[520px] w-[520px] rounded-full bg-blue-100/60 blur-3xl"/>
        <div className="pointer-events-none absolute -left-40 top-48 h-72 w-72 rounded-full bg-sky-100/50 blur-3xl"/>
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700"><Globe2 size={14}/> GLOBAL ACCESS. ONE SIMPLE PLACE.</div>
            <h1 className="max-w-2xl text-5xl font-black leading-[1.06] tracking-[-2.8px] text-[#10213d] sm:text-6xl lg:text-[68px]">Your number.<br/><span className="text-blue-600">Your world.</span><br/>Made simpler.</h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-slate-500 sm:text-lg">Discover virtual number options for SMS activations and longer-term rentals, all through one clear, easy-to-use marketplace.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="rounded-xl bg-blue-600 px-6 py-4 text-center text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700">Explore the marketplace <ArrowRight className="ml-2 inline" size={17}/></Link>
              <a href="#how-it-works" className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-center text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:text-blue-600">See how it works</a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-2"><CheckCircle2 size={15} className="text-emerald-500"/> Clear pricing</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={15} className="text-emerald-500"/> Simple management</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={15} className="text-emerald-500"/> Built with safety in mind</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[510px]">
            <div className="absolute -inset-5 rounded-[36px] bg-gradient-to-br from-blue-100 via-sky-50 to-indigo-100 blur-xl"/>
            <div className="relative rounded-[28px] border border-white bg-white p-5 shadow-[0_25px_80px_-25px_rgba(31,77,150,.24)] sm:p-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div><p className="text-xs font-semibold text-slate-400">MARKETPLACE PREVIEW</p><h2 className="mt-1 text-lg font-extrabold">Find your number</h2></div>
                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">Preview</span>
              </div>
              <div className="mt-6 rounded-2xl border border-slate-200 p-4">
                <label className="text-xs font-bold text-slate-500">Choose a country</label>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3.5"><span className="flex items-center gap-3 text-sm font-bold"><span className="text-xl">🇺🇸</span> United States</span><ChevronDown size={17} className="text-slate-400"/></div>
                <label className="mt-5 block text-xs font-bold text-slate-500">Choose a service</label>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3.5"><span className="flex items-center gap-3 text-sm font-bold"><MessageSquareText size={17} className="text-blue-600"/> SMS verification</span><ChevronDown size={17} className="text-slate-400"/></div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3"><Zap size={18} className="text-blue-600"/><p className="mt-2 text-xs font-extrabold">One-time</p><p className="mt-1 text-[10px] text-slate-500">SMS activation</p></div>
                  <div className="rounded-xl border border-slate-200 p-3"><Clock3 size={18} className="text-slate-500"/><p className="mt-2 text-xs font-extrabold">Long-term</p><p className="mt-1 text-[10px] text-slate-500">Number rental</p></div>
                </div>
                <button disabled className="mt-5 w-full cursor-not-allowed rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white opacity-90">Provider connection coming soon</button>
                <p className="mt-3 text-center text-[10px] text-slate-400">Availability will appear when verified suppliers are connected.</p>
              </div>
              <div className="mt-5 flex items-center justify-between rounded-xl bg-[#f7f9fc] px-4 py-3"><span className="text-xs font-semibold text-slate-500">Designed for global reach</span><span className="flex -space-x-1 text-lg">🇺🇸 🇬🇧 🇨🇦 🇳🇬</span></div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-slate-100 bg-[#f8faff] px-5 py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-extrabold tracking-[2px] text-blue-600">MADE FOR CLARITY</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Everything in one place</h2><p className="mt-4 leading-7 text-slate-500">A straightforward experience from choosing a number to managing your activity.</p></div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[{icon:Globe2,title:"Global choice",body:"Browse countries and services as verified supplier coverage becomes available."},{icon:MessageSquareText,title:"Two ways to use",body:"Choose a one-time SMS activation or a longer-term number rental."},{icon:ShieldCheck,title:"Clear and considered",body:"Transparent order details, account controls and safety-focused operations."}].map((item) => <article key={item.title} className="rounded-2xl border border-slate-100 bg-white p-7 shadow-[0_8px_30px_-25px_rgba(16,33,61,.25)]"><span className="grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-blue-600"><item.icon size={23}/></span><h3 className="mt-5 text-lg font-extrabold">{item.title}</h3><p className="mt-2 text-sm leading-7 text-slate-500">{item.body}</p></article>)}
          </div>
        </div>
      </section>

      <section id="countries" className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-extrabold tracking-[2px] text-blue-600">EXPLORE THE WORLD</p><h2 className="mt-3 text-3xl font-black tracking-tight">A world of possibilities</h2><p className="mt-3 text-sm text-slate-500">Country examples. Live availability is not enabled yet.</p></div><span className="text-sm font-bold text-slate-400">Coverage depends on verified providers</span></div>
          <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {countries.map((country) => <div key={country.name} className="rounded-2xl border border-slate-200 p-5 transition hover:border-blue-200 hover:shadow-lg hover:shadow-blue-50"><div className="flex items-center justify-between"><span className="text-3xl">{country.flag}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">Coming soon</span></div><h3 className="mt-4 font-extrabold">{country.name}</h3><p className="mt-1 text-sm text-slate-400">{country.code}</p><p className="mt-3 text-[11px] text-slate-400">{country.availability}</p></div>)}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="bg-[#10213d] px-5 py-20 text-white lg:px-8">
        <div className="mx-auto max-w-7xl"><div className="max-w-2xl"><p className="text-xs font-extrabold tracking-[2px] text-blue-300">HOW IT WORKS</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Simple from the start.</h2><p className="mt-4 leading-7 text-slate-300">The intended customer journey, with each order confirmed against actual supplier availability.</p></div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">{[{n:"01",title:"Choose",body:"Select a supported country, service and number option."},{n:"02",title:"Confirm",body:"Review the supplier-backed price and order terms before paying."},{n:"03",title:"Manage",body:"Track activation messages or manage your active rental in one dashboard."}].map(s=><div key={s.n} className="border-t border-white/15 pt-5"><p className="text-sm font-extrabold text-blue-300">{s.n}</p><h3 className="mt-4 text-xl font-extrabold">{s.title}</h3><p className="mt-2 max-w-xs text-sm leading-7 text-slate-300">{s.body}</p></div>)}</div>
        </div>
      </section>

      <section id="faq" className="px-5 py-16 lg:px-8"><div className="mx-auto max-w-3xl text-center"><p className="text-xs font-extrabold tracking-[2px] text-blue-600">THE NEXT STEP</p><h2 className="mt-3 text-3xl font-black tracking-tight">A clearer way to connect.</h2><p className="mt-4 leading-7 text-slate-500">El-verify is being built. Number supply, payments and account features will be enabled only after their integrations are implemented and tested.</p><Link href="/register" className="mt-7 inline-flex items-center rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-100 hover:bg-blue-700">Join the platform <ArrowRight className="ml-2" size={16}/></Link></div></section>

      <footer className="border-t border-slate-100 px-5 py-8 lg:px-8"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row"><Brand/><div className="text-center text-xs text-slate-400 sm:text-right"><p>© {new Date().getFullYear()} El-verify. All rights reserved.</p><p className="mt-1">A product by <span className="font-bold text-slate-600">Mazi Saint Concepts</span></p></div></div></footer>
    </main>
  );
}
