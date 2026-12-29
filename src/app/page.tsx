"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronDown, CircleHelp, Clock3, Globe2, LockKeyhole, Menu, MessageSquare, Search, ShieldCheck, WalletCards } from "lucide-react";

const countryCodes = "AD AE AF AG AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const destinations = countryCodes.map((code) => ({ code, name: regionNames.of(code) || code, flag: String.fromCodePoint(...[...code].map((char) => 127397 + char.charCodeAt(0))), region: "Worldwide" })).sort((a, b) => a.name.localeCompare(b.name));

function Brand() {
  return <Link href="/" className="brand" aria-label="El-verify home"><span className="brand-symbol">e<span>.</span></span><span className="brand-word">el-verify<small>BY MAZI SAINT CONCEPTS</small></span></Link>;
}

export default function Home() {
  const [country, setCountry] = useState("");
  const [kind, setKind] = useState("activation");
  const [service, setService] = useState("");
  const [searched, setSearched] = useState(false);

  const runSearch = () => setSearched(true);

  return (
    <main className="site-shell">
      <div className="utility-bar"><span><i className="live-dot" /> A GLOBAL NUMBER MARKETPLACE</span><span>BUILT FOR CLEAR, RESPONSIBLE ACCESS <b>↗</b></span></div>
      <header className="header">
        <div className="header-inner"><Brand />
          <nav className="nav"><a href="#marketplace">Find a number</a><a href="#how-it-works">How it works</a><a href="#coverage">Coverage</a><a href="#trust">Trust & safety</a></nav>
          <div className="header-right"><Link href="/login" className="sign-in">Sign in</Link><Link href="/register" className="create-account">Create account <ArrowUpRight size={15}/></Link></div>
        </div>
      </header>

      <section className="intro">
        <div className="intro-copy">
          <div className="overline"><span>01</span> / THE NUMBER MARKETPLACE</div>
          <h1>Numbers without<br/>the <em>runaround.</em></h1>
          <p className="intro-lede">Find a number for the task at hand. Choose a country, decide how long you need it, and keep every order in one place.</p>
          <div className="intro-meta"><span><Globe2 size={15}/> International reach</span><span><ShieldCheck size={15}/> Responsible supply</span><span><WalletCards size={15}/> Clear pricing</span></div>
        </div>
        <div className="intro-aside">
          <div className="aside-index">ELV / 001</div>
          <div className="signal-art" aria-hidden="true"><div className="signal-ring ring-a"/><div className="signal-ring ring-b"/><div className="signal-ring ring-c"/><div className="signal-center"><span>EV</span></div><i className="signal-point p-a"/><i className="signal-point p-b"/><i className="signal-point p-c"/><i className="signal-point p-d"/></div>
          <div className="aside-caption"><span>CONNECTED BY DESIGN</span><span>EST. FOR EVERYWHERE</span></div>
        </div>
      </section>

      <section className="search-wrap" id="marketplace">
        <div className="search-heading"><div><div className="section-tag">START HERE <span>— 01</span></div><h2>What do you need?</h2></div><span className="availability-label"><i/> INVENTORY CONNECTION PENDING</span></div>
        <div className="search-panel">
          <div className="field-block"><label htmlFor="country">COUNTRY OR REGION</label><div className="select-shell"><Globe2 size={17}/><select id="country" value={country} onChange={e=>{setCountry(e.target.value);setSearched(false)}}><option value="">Choose destination</option>{destinations.map(d=><option key={d.code} value={d.code}>{d.flag} {d.name}</option>)}</select><ChevronDown size={15}/></div></div>
          <div className="field-block"><label>NUMBER FORMAT</label><div className="choice-group"><button type="button" className={kind==="activation"?"choice active":"choice"} onClick={()=>{setKind("activation");setSearched(false)}}><MessageSquare size={16}/> One-time SMS</button><button type="button" className={kind==="rental"?"choice active":"choice"} onClick={()=>{setKind("rental");setSearched(false)}}><Clock3 size={16}/> Rental</button></div></div>
          <div className="field-block"><label htmlFor="service">SERVICE</label><div className="select-shell"><Search size={17}/><select id="service" value={service} onChange={e=>{setService(e.target.value);setSearched(false)}}><option value="">Choose service</option><option value="general">General / other permitted use</option><option value="business">Business communications</option><option value="testing">Software testing</option></select><ChevronDown size={15}/></div></div>
          <button className="search-button" onClick={runSearch}>Search inventory <ArrowRight size={17}/></button>
        </div>
        {searched && <div className="search-feedback"><LockKeyhole size={17}/><div><b>Live inventory isn't connected yet.</b><span>{country ? "Your destination" : "Your search"} has been selected, but El-verify won't display prices or numbers until an authorized supplier confirms availability.</span></div></div>}
        <div className="search-foot"><span><LockKeyhole size={13}/> No live stock or pricing is being advertised yet.</span><span>ACTIVATIONS + RENTALS</span></div>
      </section>

      <section className="catalogue" id="coverage">
        <div className="catalogue-head"><div><div className="section-tag">THE DIRECTORY <span>— 02</span></div><h2>Start with a <em>destination.</em></h2></div><p>Explore the markets El-verify is being built to serve. These are examples, not a representation of current number stock.</p></div>
        <div className="directory">
          <div className="directory-label"><span>DESTINATION</span><span>REGION</span><span>COUNTRY CODE</span><span>STATUS</span></div>
          {destinations.map((d,i)=><div className="destination-row" key={d.code}><span className="destination-name"><small>{String(i+1).padStart(2,"0")}</small><b>{d.flag} {d.name}</b></span><span className="destination-region">{d.region}</span><span className="destination-dial">{d.code}</span><span className="destination-status">PLANNED</span><ArrowUpRight size={16}/></div>)}
        </div>
        <p className="directory-note">Coverage will be published only after supplier inventory, local rules and supported services have been verified.</p>
      </section>

      <section className="formats">
        <div className="formats-title"><div className="section-tag">TWO WAYS TO CONNECT <span>— 03</span></div><h2>Choose the right<br/><em>kind of access.</em></h2></div>
        <article className="format-card"><div className="format-top"><span>01 / SHORT-TERM</span><MessageSquare size={20}/></div><h3>SMS activation</h3><p>For a single, time-limited message workflow where the supplier and the service terms explicitly allow it.</p><div className="format-rule"/><span className="format-bottom">ONE-TIME USE <ArrowUpRight size={15}/></span></article>
        <article className="format-card"><div className="format-top"><span>02 / EXTENDED</span><Clock3 size={20}/></div><h3>Number rental</h3><p>Keep an eligible number for a defined period. Review renewal, expiry and continued-use terms upfront.</p><div className="format-rule"/><span className="format-bottom">DEFINED DURATION <ArrowUpRight size={15}/></span></article>
      </section>

      <section className="workflow" id="how-it-works"><div className="workflow-intro"><div className="section-tag">A STRAIGHTFORWARD FLOW <span>— 04</span></div><h2>Know what happens<br/>at <em>every step.</em></h2><p>We want the process to be predictable: clear terms before payment, useful order information afterwards.</p></div><div className="workflow-steps"><div><span>01</span><section><h3>Choose a destination</h3><p>Browse countries and supported services backed by verified supplier coverage.</p></section><ArrowDownRight size={18}/></div><div><span>02</span><section><h3>Compare the details</h3><p>Check the number type, duration, price, limitations and applicable requirements.</p></section><ArrowDownRight size={18}/></div><div><span>03</span><section><h3>Manage your order</h3><p>Follow activation messages, rental status and payment records from your account.</p></section><ArrowDownRight size={18}/></div></div></section>

      <section className="trust" id="trust"><div className="trust-icon"><ShieldCheck size={25}/></div><div className="trust-copy"><div className="section-tag">OUR OPERATING PRINCIPLES <span>— 05</span></div><h2>Access, with<br/><em>accountability.</em></h2><p>El-verify is being built around authorized suppliers, transparent charges and responsible use. We won't claim availability we can't verify, or position the service as a way to bypass identity checks, platform safeguards or local law.</p></div><div className="trust-list"><div><Check size={16}/><span><b>Authorized supply</b><small>Provider and coverage checks</small></span></div><div><Check size={16}/><span><b>Transparent records</b><small>Wallet and order history</small></span></div><div><Check size={16}/><span><b>Responsible use</b><small>Abuse controls and compliance</small></span></div></div></section>

      <section className="closing"><div><div className="section-tag">EL-VERIFY / GLOBAL NUMBER MARKETPLACE</div><h2>One place to manage<br/><em>every connection.</em></h2></div><Link href="/register" className="closing-link">Create your account <ArrowUpRight size={17}/></Link><span className="closing-code">ELV—GLOBAL / 2026</span></section>
      <footer className="footer"><div className="footer-main"><Brand/><p>A clearer way to discover<br/>and manage number services.</p><div className="footer-links"><a href="#marketplace">Marketplace</a><a href="#coverage">Destinations</a><a href="#trust">Trust & safety</a><Link href="/login">Sign in</Link><a href="mailto:support@el-verify.com">Contact</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} EL-VERIFY. ALL RIGHTS RESERVED.</span><span>AN INDEPENDENT PRODUCT BY <b>MAZI SAINT CONCEPTS</b></span></div></footer>
    </main>
  );
}
