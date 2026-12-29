"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, CircleAlert, Clock3, Globe2, LoaderCircle, RefreshCw, Signal, Wifi } from "lucide-react";

type Country = { ID: number; name: string; short_name: string; cc?: string; region?: string };
type Service = { ID: number; name: string; favourite?: number };
type Catalog = { countries: Country[]; services: Service[]; provider: string; orderReady?: boolean };
type Pool = { id: number; priceUsd: number; amountNgn: number; fxRate: number; markupPercent: number; serviceName: string; countryName: string };
type Availability = { stock: number; pools: Pool[]; currency: string; customerCurrency: string; checkedAt: string };
type RentalCountry = { id: number; name: string; region: string; pool: number | null; durations: number[] };
type RentalPricing = { country: { id: number; name: string }; terms: { days: number; priceUsd: number; amountNgn: number; fxRate: number; markupPercent: number; stock: number }[]; currency: string };

function naira(value: number) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(value);
}

export default function LiveMarketplace() {
  const [mode, setMode] = useState<"activation" | "rental">("activation");
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [rentalCountries, setRentalCountries] = useState<RentalCountry[]>([]);
  const [catalogError, setCatalogError] = useState("");
  const [orderReady, setOrderReady] = useState(false);
  const [rentalOrderReady, setRentalOrderReady] = useState(false);
  const [countryId, setCountryId] = useState("");
  const [serviceQuery, setServiceQuery] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [rentalPricing, setRentalPricing] = useState<RentalPricing | null>(null);
  const [selectedPool, setSelectedPool] = useState("");
  const [selectedDays, setSelectedDays] = useState("");
  const [inventoryError, setInventoryError] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [checking, setChecking] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/marketplace/catalog").then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not load services."); return data as Catalog; }),
      fetch("/api/marketplace/rentals").then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not load rental destinations."); return data as { countries: RentalCountry[]; orderReady?: boolean; rentalPurchaseReady?: boolean }; }),
    ]).then(([numberCatalog, rentals]) => {
      if (!active) return;
      setCatalog(numberCatalog);
      setRentalCountries(rentals.countries || []);
      setOrderReady(numberCatalog.orderReady === true);
      setRentalOrderReady(rentals.rentalPurchaseReady === true);
    }).catch(error => { if (active) setCatalogError(error instanceof Error ? error.message : "Supplier catalogue unavailable."); })
      .finally(() => { if (active) setLoadingCatalog(false); });
    return () => { active = false; };
  }, []);

  const filteredServices = useMemo(() => {
    const query = serviceQuery.trim().toLowerCase();
    if (!catalog) return [];
    if (!query) return catalog.services;
    return catalog.services.filter(item => item.name.toLowerCase().includes(query));
  }, [catalog, serviceQuery]);

  const chosenCountry = mode === "activation"
    ? catalog?.countries.find(item => String(item.ID) === countryId)
    : rentalCountries.find(item => String(item.id) === countryId);
  const chosenService = catalog?.services.find(item => String(item.ID) === serviceId);
  const selectedPrice = availability?.pools.find(pool => String(pool.id) === selectedPool);
  const selectedTerm = rentalPricing?.terms.find(term => String(term.days) === selectedDays);

  function changeMode(next: "activation" | "rental") {
    setMode(next); setCountryId(""); setServiceId(""); setServiceQuery(""); setAvailability(null); setRentalPricing(null);
    setSelectedPool(""); setSelectedDays(""); setInventoryError(""); setAcceptedTerms(false); setIdempotencyKey(crypto.randomUUID());
  }

  async function checkAvailability() {
    if (!countryId || !serviceId) {
      setInventoryError("Choose a country and an approved service first.");
      return;
    }
    setChecking(true); setInventoryError(""); setAvailability(null); setRentalPricing(null);
    try {
      const url = mode === "activation"
        ? `/api/marketplace/inventory?country=${encodeURIComponent(countryId)}&service=${encodeURIComponent(serviceId)}`
        : `/api/marketplace/rentals/pricing?id=${encodeURIComponent(countryId)}${serviceId ? `&service=${encodeURIComponent(serviceId)}` : ""}`;
      const response = await fetch(url, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not check current availability.");
      if (mode === "activation") {
        setAvailability(data);
        setSelectedPool(data.pools?.[0] ? String(data.pools[0].id) : "");
      } else {
        setRentalPricing(data);
        setSelectedDays(data.terms?.length ? String(data.terms.find((term: RentalPricing["terms"][number]) => term.stock > 0)?.days ?? data.terms[0].days) : "");
      }
    } catch (error) {
      setInventoryError(error instanceof Error ? error.message : "Could not check availability. Try again.");
    } finally { setChecking(false); }
  }

  async function placeOrder() {
    if (!orderReady) { setInventoryError("Checkout is temporarily locked while the supplier API key is being rotated and secured in Railway."); return; }
    if (mode === "rental" && !rentalOrderReady) { setInventoryError("Long-term rental checkout is temporarily paused until the supplier confirms enforceable maximum-price protection. You can still browse rental prices."); return; }
    if (!acceptedTerms) { setInventoryError("Please accept the responsible-use terms before ordering."); return; }
    if (mode === "activation" && (!availability || !selectedPrice || availability.stock < 1)) return;
    if (mode === "rental" && (!rentalPricing || !selectedTerm || selectedTerm.stock < 1)) return;
    setOrdering(true); setInventoryError("");
    try {
      const storageKey = `elv-order:${mode}:${countryId}:${serviceId}:${mode === "activation" ? selectedPool : selectedDays}`;
      const stableKey = sessionStorage.getItem(storageKey) || idempotencyKey;
      sessionStorage.setItem(storageKey, stableKey);
      const response = await fetch(mode === "activation" ? "/api/orders/activation" : "/api/orders/rental", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countryId: Number(countryId),
          ...(mode === "activation" ? { serviceId: Number(serviceId), poolId: Number(selectedPool) } : { days: Number(selectedDays), ...(serviceId ? { serviceId: Number(serviceId) } : {}) }),
          acceptedTerms: true,
          idempotencyKey: stableKey,
        }),
      });
      const data = await response.json();
      if (response.status === 401) { setInventoryError("Please sign in first. Your selection is ready; sign in and return to the marketplace."); return; }
      if (!response.ok && response.status !== 202) throw new Error(data.error || "The supplier could not complete this order.");
      if (response.status !== 202) sessionStorage.removeItem(storageKey);
      window.location.assign("/dashboard/numbers");
    } catch (error) {
      setInventoryError(error instanceof Error ? error.message : "Could not place the order.");
    } finally { setOrdering(false); }
  }

  return (
    <section className="search-wrap" id="marketplace">
      <div className="search-heading">
        <div><div className="section-tag">LIVE SUPPLIER INVENTORY <span>— 01</span></div><h2>Find an available number.</h2></div>
        <span className="availability-label"><i/> {catalog ? "SMSPOOL CONNECTED" : "CONNECTING TO SUPPLIER"}</span>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => changeMode("activation")} className={`rounded-full px-5 py-3 text-sm font-semibold transition ${mode === "activation" ? "bg-[#315b49] text-white" : "border border-[#d6ddd4] bg-white text-[#315b49]"}`}>Buy a one-time number</button>
        <button type="button" onClick={() => changeMode("rental")} className={`rounded-full px-5 py-3 text-sm font-semibold transition ${mode === "rental" ? "bg-[#315b49] text-white" : "border border-[#d6ddd4] bg-white text-[#315b49]"}`}>Rent a number</button>
      </div>
      <div className="search-panel">
        <div className="field-block">
          <label htmlFor="live-country">COUNTRY / DESTINATION</label>
          <div className="select-shell"><Globe2 size={17}/><select id="live-country" value={countryId} onChange={event => { setCountryId(event.target.value); setAvailability(null); setRentalPricing(null); setIdempotencyKey(crypto.randomUUID()); }} disabled={!catalog}><option value="">{loadingCatalog ? "Loading countries…" : "Choose a country"}</option>{mode === "activation" ? catalog?.countries.map(item => <option key={item.ID} value={item.ID}>{item.name} ({item.short_name})</option>) : rentalCountries.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          {mode === "rental" && <span className="mt-1 block text-[11px] text-slate-400">{rentalCountries.length} destinations currently offer rental products.</span>}
        </div>
        <div className="field-block">
          <label htmlFor="live-service-search">SERVICE / PLATFORM {mode === "rental" && <span className="font-normal text-slate-400">· required</span>}</label>
          <input id="live-service-search" className="w-full rounded-xl border border-[#d9ded7] bg-white px-4 py-3 text-sm outline-none focus:border-[#315b49]" value={serviceQuery} onChange={event => { setServiceQuery(event.target.value); setServiceId(""); setAvailability(null); setRentalPricing(null); setIdempotencyKey(crypto.randomUUID()); }} placeholder="Search approved services…" disabled={!catalog}/>
          <select className="mt-2 w-full rounded-xl border border-[#d9ded7] bg-white px-4 py-3 text-sm outline-none focus:border-[#315b49]" aria-label="Select service" value={serviceId} onChange={event => { setServiceId(event.target.value); setAvailability(null); setRentalPricing(null); setIdempotencyKey(crypto.randomUUID()); }} disabled={!catalog || filteredServices.length === 0}>
            <option value="">Select an approved service</option>
            {filteredServices.map(item => <option key={item.ID} value={item.ID}>{item.name}</option>)}
          </select>
          <span className="mt-1 block text-[11px] text-slate-400">{catalog ? `${catalog.services.length.toLocaleString()} approved services` : "Loading services…"}</span>
        </div>
        <button className="search-button disabled:cursor-not-allowed disabled:opacity-50" onClick={checkAvailability} disabled={checking || !countryId || !serviceId}>{checking ? "Checking live stock…" : mode === "activation" ? "Check number stock" : "Check rental prices"} {checking ? <LoaderCircle size={17} className="animate-spin"/> : <ArrowRight size={17}/>}</button>
      </div>

      {catalogError && <div className="mt-4 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><CircleAlert size={18}/>{catalogError}</div>}
      {!loadingCatalog && ((mode === "activation" && !orderReady) || (mode === "rental" && (!orderReady || !rentalOrderReady))) && <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><CircleAlert size={18} className="mt-0.5 shrink-0"/><span>{mode === "activation" ? "Purchases are temporarily paused while the SMSPool API credential is secured. You can still check live stock and prices." : !orderReady ? "Rental checkout is temporarily paused while the SMSPool API credential is secured." : "Rental checkout is paused until supplier-enforced maximum-price protection is confirmed. This prevents a rental from being sold below its supplier cost."}</span></div>}
      {inventoryError && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><span className="flex items-center gap-2"><CircleAlert size={18}/>{inventoryError}</span>{inventoryError.includes("sign in") && <a href="/login" className="font-bold underline">Sign in</a>}</div>}

      {availability && <div className="mt-5 rounded-2xl border border-[#dfe4dc] bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[11px] font-bold uppercase tracking-[.16em] text-[#718071]">LIVE AVAILABILITY RESULT</div><h3 className="mt-2 text-xl font-semibold text-[#1b2922]">{chosenService?.name} · {chosenCountry?.name}</h3><p className="mt-1 text-xs text-slate-500">Updated {new Date(availability.checkedAt).toLocaleTimeString()}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-[#edf4ed] px-3 py-2 text-xs font-bold text-[#315b49]"><Wifi size={14}/> Live supplier check</span></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-[#f4f6f1] p-4"><div className="text-xs text-slate-500">Numbers currently in stock</div><div className="mt-2 text-3xl font-semibold tabular-nums text-[#244c3a]">{availability.stock.toLocaleString()}</div></div><div className="rounded-xl bg-[#f4f6f1] p-4"><div className="text-xs text-slate-500">Customer price (including service fee)</div><div className="mt-2 text-3xl font-semibold tabular-nums text-[#244c3a]">{selectedPrice ? naira(selectedPrice.amountNgn) : "—"}</div><div className="mt-1 text-[11px] text-slate-500">Supplier cost converted to NGN, plus El-verify markup.</div></div></div>
        {availability.stock > 0 && availability.pools.length > 0 ? <div className="mt-5"><label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500" htmlFor="pool-choice">Choose available price</label><select id="pool-choice" value={selectedPool} onChange={event => { setSelectedPool(event.target.value); setIdempotencyKey(crypto.randomUUID()); }} className="w-full rounded-xl border border-[#d9ded7] bg-white px-4 py-3 text-sm">{availability.pools.map(pool => <option key={pool.id} value={pool.id}>Pool {pool.id} · {naira(pool.amountNgn)}</option>)}</select><button onClick={placeOrder} disabled={ordering || !acceptedTerms || !orderReady} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#315b49] px-5 py-4 text-sm font-bold text-white disabled:opacity-50">{ordering ? <LoaderCircle size={17} className="animate-spin"/> : <ArrowRight size={17}/>} {ordering ? "Securing your number…" : `Buy number · ${selectedPrice ? naira(selectedPrice.amountNgn) : ""}`}</button></div> : <div className="mt-5 rounded-xl bg-[#f7f7f4] p-4 text-sm text-slate-600">No numbers are currently available for this country and service.</div>}
      </div>}

      {rentalPricing && <div className="mt-5 rounded-2xl border border-[#dfe4dc] bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[11px] font-bold uppercase tracking-[.16em] text-[#718071]">LONG-TERM RENTAL OPTIONS</div><h3 className="mt-2 text-xl font-semibold text-[#1b2922]">{rentalPricing.country.name}{chosenService ? ` · ${chosenService.name}` : ""}</h3><p className="mt-1 text-xs text-slate-500">Live duration pricing and stock from the supplier.</p></div><span className="inline-flex items-center gap-2 rounded-full bg-[#edf4ed] px-3 py-2 text-xs font-bold text-[#315b49]"><Clock3 size={14}/> Rental</span></div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">{rentalPricing.terms.map(term => <button key={term.days} onClick={() => { setSelectedDays(String(term.days)); setIdempotencyKey(crypto.randomUUID()); }} disabled={term.stock === 0} className={`rounded-xl border p-4 text-left transition ${selectedDays === String(term.days) ? "border-[#315b49] bg-[#f0f5ef]" : "border-[#e1e5df] bg-white"} disabled:opacity-40`}><div className="flex items-center justify-between"><span className="font-semibold text-[#26372d]">{term.days} days</span><span className="text-xs text-slate-500">{term.stock < 0 ? "Stock check unavailable" : term.stock === 0 ? "Out of stock" : `${term.stock} in stock`}</span></div><div className="mt-2 text-2xl font-semibold text-[#244c3a]">{naira(term.amountNgn)}</div></button>)}</div>
        {rentalPricing.terms.length > 0 && <><button onClick={placeOrder} disabled={ordering || !selectedTerm || selectedTerm.stock !== undefined && selectedTerm.stock < 1 || !acceptedTerms || !orderReady || !rentalOrderReady} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#315b49] px-5 py-4 text-sm font-bold text-white disabled:opacity-50">{ordering ? <LoaderCircle size={17} className="animate-spin"/> : <ArrowRight size={17}/>} {ordering ? "Securing your rental…" : !rentalOrderReady ? "Rental checkout paused — price protection pending" : selectedTerm?.stock === -1 ? "Rent — stock confirmation required" : selectedTerm ? `Rent for ${selectedTerm.days} days · ${naira(selectedTerm.amountNgn)}` : "Choose a rental term"}</button></>}
      </div>}

      {(availability || rentalPricing) && <label className="mt-4 flex items-start gap-3 text-xs leading-5 text-slate-600"><input type="checkbox" checked={acceptedTerms} onChange={event => setAcceptedTerms(event.target.checked)} className="mt-0.5"/> I will use this number only for a service allowed by the supplier and will not use it to bypass identity checks, financial, government or telecom restrictions, or another platform's safeguards.</label>}

      <div className="search-foot"><span><Signal size={13}/> Live stock and prices are not guaranteed until the supplier confirms an order.</span><span>{mode === "activation" ? "ONE-TIME SMS ACTIVATIONS" : "LONG-TERM NUMBER RENTALS"}</span></div>
    </section>
  );
}
