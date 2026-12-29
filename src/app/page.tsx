import Link from "next/link";
import { ArrowUpRight, ArrowRight, Globe2, ShieldCheck, MessageSquareText, Clock3, Search, ChevronRight, RadioTower, Wallet, Activity, LockKeyhole } from "lucide-react";

const regions = [
  { flag: "🇺🇸", name: "United States", dial: "+1", tag: "North America" },
  { flag: "🇬🇧", name: "United Kingdom", dial: "+44", tag: "Europe" },
  { flag: "🇨🇦", name: "Canada", dial: "+1", tag: "North America" },
  { flag: "🇳🇬", name: "Nigeria", dial: "+234", tag: "Africa" },
  { flag: "🇩🇪", name: "Germany", dial: "+49", tag: "Europe" },
  { flag: "🇦🇪", name: "United Arab Emirates", dial: "+971", tag: "Middle East" },
];

function Brand() {
  return <Link href="/" className="brand" aria-label="El-verify home">
    <span className="brand-mark"><span /></span>
    <span className="brand-type"><strong>el-verify<span>.</span></strong><small>GLOBAL NUMBER MARKETPLACE</small></span>
  </Link>;
}

export default function Home() {
  return (
    <main>
      <div className="topline"><span>BUILT FOR A CONNECTED WORLD</span><span className="topline-right"><i /> PLATFORM IN DEVELOPMENT</span></div>
      <header className="site-header">
        <div className="header-inner">
          <Brand />
          <nav className="main-nav"><a href="#marketplace">Marketplace</a><a href="#coverage">Coverage</a><a href="#how-it-works">How it works</a><a href="#standards">Our standards</a></nav>
          <div className="header-actions"><Link href="/login" className="login-link">Log in</Link><Link href="/register" className="header-cta">Create account <ArrowUpRight size={15}/></Link></div>
        </div>
      </header>

      <section className="hero">
        <div className="hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> GLOBAL NUMBER ACCESS <span className="eyebrow-index">01 / 04</span></div>
            <h1>One world.<br/><em>More ways</em><br/>to connect.</h1>
            <p className="hero-intro">A considered marketplace for virtual numbers. Find the right country, choose how long you need it, and manage every order from one place.</p>
            <div className="hero-actions"><Link href="/register" className="button-primary">Get started <ArrowRight size={17}/></Link><a href="#marketplace" className="text-link">Explore the marketplace <span>↘</span></a></div>
            <div className="hero-footnote"><span className="footnote-symbol">✳</span><span>One-time SMS activations and longer-term rentals.<br/><b>Supplier-backed availability. No invented stock.</b></span></div>
          </div>

          <div className="hero-art" aria-label="Illustration of a connected global number network">
            <div className="art-top"><span>ELV / NETWORK OVERVIEW</span><span>FIG. 001</span></div>
            <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
            <div className="world-core"><div className="core-ring"><Globe2 size={72} strokeWidth={0.85}/></div><span className="core-label">GLOBAL<br/>CONNECTIVITY</span></div>
            <div className="node node-us"><span className="node-dot" /><b>US</b><small>+1</small></div>
            <div className="node node-uk"><span className="node-dot" /><b>UK</b><small>+44</small></div>
            <div className="node node-ng"><span className="node-dot" /><b>NG</b><small>+234</small></div>
            <div className="node node-ae"><span className="node-dot" /><b>AE</b><small>+971</small></div>
            <div className="art-bottom"><span>NETWORK MAP / CONCEPT</span><span>01 — GLOBAL REACH</span></div>
            <div className="art-stamp"><RadioTower size={18}/><span>CONNECTED<br/>BY DESIGN</span></div>
          </div>
        </div>
        <div className="hero-bottom"><span>DESIGNED FOR INDIVIDUALS & BUSINESSES</span><span>SMS ACTIVATION <b>／</b> NUMBER RENTAL <b>／</b> ACCOUNT MANAGEMENT</span></div>
      </section>

      <section id="marketplace" className="market-section">
        <div className="section-heading"><div><div className="eyebrow dark"><span className="eyebrow-line"/> THE MARKETPLACE</div><h2>Find your place<br/>in the <em>network.</em></h2></div><p>Choose a destination and a number format that suits the job. When verified suppliers are connected, available options and exact prices will appear here.</p></div>
        <div className="finder">
          <div className="finder-head"><div><span className="micro-label">01 / DISCOVERY TOOL</span><h3>Explore number options</h3></div><span className="status-pill"><i/> PREVIEW MODE</span></div>
          <div className="finder-fields">
            <div className="finder-field"><label>DESTINATION</label><div><Globe2 size={18}/><span>Select a country</span><ChevronRight size={16}/></div></div>
            <div className="finder-field"><label>NUMBER TYPE</label><div><MessageSquareText size={18}/><span>SMS activation or rental</span><ChevronRight size={16}/></div></div>
            <div className="finder-field"><label>USE CASE</label><div><Search size={18}/><span>Select a supported service</span><ChevronRight size={16}/></div></div>
            <button className="finder-submit" disabled>Browse numbers <ArrowRight size={17}/></button>
          </div>
          <div className="finder-note"><LockKeyhole size={14}/> Ordering will open after supplier, payment and compliance checks are complete.</div>
        </div>
        <div className="product-types">
          <article><span className="type-number">01</span><div className="type-icon"><MessageSquareText size={21}/></div><div><h3>SMS activation</h3><p>For a single, time-limited verification workflow where the supplier and use case permit it.</p></div><span className="type-arrow">↗</span></article>
          <article><span className="type-number">02</span><div className="type-icon"><Clock3 size={21}/></div><div><h3>Number rental</h3><p>Keep an eligible number for a defined period, with renewal terms shown upfront.</p></div><span className="type-arrow">↗</span></article>
        </div>
      </section>

      <section id="coverage" className="coverage-section">
        <div className="coverage-head"><div><div className="eyebrow"><span className="eyebrow-line"/> DESTINATIONS</div><h2>Local numbers.<br/><em>Global perspective.</em></h2></div><div className="coverage-aside"><span className="big-index">06</span><p>Example destinations<br/>not live inventory</p></div></div>
        <div className="country-grid">{regions.map((r, i) => <div className="country-row" key={r.name}><span className="country-index">0{i+1}</span><span className="country-flag">{r.flag}</span><div className="country-name"><b>{r.name}</b><small>{r.tag}</small></div><span className="country-dial">{r.dial}</span><span className="country-state">PLANNED</span><ArrowUpRight size={17} className="country-arrow"/></div>)}</div>
        <p className="coverage-disclaimer">Country examples illustrate the intended marketplace. Actual country and service availability will depend on authorized supplier coverage and local requirements.</p>
      </section>

      <section id="how-it-works" className="process-section">
        <div className="process-title"><div className="eyebrow"><span className="eyebrow-line"/> A CLEARER PROCESS</div><h2>From search<br/>to <em>in control.</em></h2><p>No guesswork. Each step is designed to make the details clear before you commit.</p></div>
        <div className="process-list">
          <div className="process-item"><span>01</span><div><h3>Choose your destination</h3><p>Browse countries and supported services based on real supplier coverage.</p></div><Globe2 size={22}/></div>
          <div className="process-item"><span>02</span><div><h3>Pick the right format</h3><p>Compare one-time activation with a longer-term rental and review the terms.</p></div><Clock3 size={22}/></div>
          <div className="process-item"><span>03</span><div><h3>Pay and manage securely</h3><p>See the full price before checkout, then follow activity from your account.</p></div><Wallet size={22}/></div>
        </div>
      </section>

      <section id="standards" className="standards-section"><div className="standards-mark"><ShieldCheck size={31}/></div><div><div className="eyebrow"><span className="eyebrow-line"/> BUILT ON TRUST</div><h2>Access should be<br/><em>clear. Safe. Accountable.</em></h2><p>El-verify is being built around authorized supply, transparent pricing, secure payments and responsible use. We will not list unsupported numbers or promise access that a supplier cannot provide.</p></div><div className="standard-points"><div><ShieldCheck size={18}/><span><b>Verified supply</b><small>Coverage confirmed with providers</small></span></div><div><Activity size={18}/><span><b>Transparent activity</b><small>Clear order and wallet records</small></span></div><div><LockKeyhole size={18}/><span><b>Security by design</b><small>Account and payment safeguards</small></span></div></div></section>

      <section className="closing-section"><div className="closing-kicker">EL-VERIFY / YOUR GLOBAL NUMBER MARKETPLACE</div><h2>Make every<br/><em>connection count.</em></h2><Link href="/register" className="button-light">Create your account <ArrowUpRight size={17}/></Link><span className="closing-orbit" /></section>

      <footer className="site-footer"><div className="footer-main"><Brand/><p>Global number services,<br/>thoughtfully brought together.</p><div className="footer-links"><a href="#marketplace">Marketplace</a><a href="#coverage">Destinations</a><a href="#how-it-works">How it works</a><Link href="/login">Log in</Link></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} EL-VERIFY. ALL RIGHTS RESERVED.</span><span>BY <b>MAZI SAINT CONCEPTS</b></span><span>GLOBAL NUMBER MARKETPLACE</span></div></footer>
    </main>
  );
}
