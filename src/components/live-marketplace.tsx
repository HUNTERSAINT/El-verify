"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, CircleAlert, Globe2, LoaderCircle, Search, Signal, Wifi } from "lucide-react";

type Country = { ID: number; name: string; short_name: string; cc?: string; region?: string };
type Service = { ID: number; name: string; favourite?: number };
type Catalog = { countries: Country[]; services: Service[]; provider: string };
type Availability = { stock: number; pools: { id: number; priceUsd: number; serviceName: string; countryName: string }[]; currency: string; checkedAt: string };

export default function LiveMarketplace() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [countryId, setCountryId] = useState("");
  const [serviceQuery, setServiceQuery] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [inventoryError, setInventoryError] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/marketplace/catalog")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load supplier catalogue.");
        if (active) setCatalog(data);
      })
      .catch((error) => { if (active) setCatalogError(error.message || "Catalogue unavailable."); })
      .finally(() => { if (active) setLoadingCatalog(false); });
    return () => { active = false; };
  }, []);

  const filteredServices = useMemo(() => {
    const query = serviceQuery.trim().toLowerCase();
    if (!catalog) return [];
    if (!query) return catalog.services.slice(0, 60);
    return catalog.services.filter((item) => item.name.toLowerCase().includes(query)).slice(0, 100);
  }, [catalog, serviceQuery]);

  async function checkAvailability() {
    if (!countryId || !serviceId) {
      setInventoryError("Choose a country and a service first.");
      return;
    }
    setChecking(true);
    setInventoryError("");
    setAvailability(null);
    try {
      const response = await fetch(`/api/marketplace/inventory?country=${encodeURIComponent(countryId)}&service=${encodeURIComponent(serviceId)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not check live stock.");
      setAvailability(data);
    } catch (error) {
      setInventoryError(error instanceof Error ? error.message : "Could not check live stock. Try again.");
    } finally {
      setChecking(false);
    }
  }

  const chosenCountry = catalog?.countries.find((item) => String(item.ID) === countryId);
  const chosenService = catalog?.services.find((item) => String(item.ID) === serviceId);
  const cheapest = availability?.pools[0];

  return (
    <section className="search-wrap" id="marketplace">
      <div className="search-heading">
        <div><div className="section-tag">LIVE SUPPLIER INVENTORY <span>— 01</span></div><h2>Find an available number.</h2></div>
        <span className="availability-label"><i/> {catalog ? "SMSPOOL CONNECTED" : "CONNECTING TO SUPPLIER"}</span>
      </div>
      <div className="search-panel">
        <div className="field-block">
          <label htmlFor="live-country">COUNTRY / DESTINATION</label>
          <div className="select-shell"><Globe2 size={17}/><select id="live-country" value={countryId} onChange={(event) => { setCountryId(event.target.value); setAvailability(null); }} disabled={!catalog}><option value="">{loadingCatalog ? "Loading countries…" : "Choose a country"}</option>{catalog?.countries.map((item) => <option key={item.ID} value={item.ID}>{item.name} ({item.short_name})</option>)}</select></div>
        </div>
        <div className="field-block">
          <label htmlFor="live-service-search">SERVICE / PLATFORM</label>
          <input id="live-service-search" className="w-full rounded-xl border border-[#d9ded7] bg-white px-4 py-3 text-sm outline-none focus:border-[#315b49]" value={serviceQuery} onChange={(event) => { setServiceQuery(event.target.value); setServiceId(""); setAvailability(null); }} placeholder="Search 1,400+ services…" disabled={!catalog}/>
          <select className="mt-2 w-full rounded-xl border border-[#d9ded7] bg-white px-4 py-3 text-sm outline-none focus:border-[#315b49]" aria-label="Select service" value={serviceId} onChange={(event) => { setServiceId(event.target.value); setAvailability(null); }} disabled={!catalog || filteredServices.length === 0}>
            <option value="">{serviceQuery ? (filteredServices.length ? "Select matching service" : "No matching service") : "Popular A–Z selection (type to filter)"}</option>
            {filteredServices.map((item) => <option key={item.ID} value={item.ID}>{item.name}</option>)}
          </select>
          <span className="mt-1 block text-[11px] text-slate-400">{catalog ? `${catalog.services.length.toLocaleString()} services in supplier catalogue` : "Loading service catalogue…"}</span>
        </div>
        <button className="search-button disabled:cursor-not-allowed disabled:opacity-50" onClick={checkAvailability} disabled={checking || !countryId || !serviceId}>{checking ? "Checking live stock…" : "Check availability"} {checking ? <LoaderCircle size={17} className="animate-spin"/> : <ArrowRight size={17}/>}</button>
      </div>

      {catalogError && <div className="mt-4 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><CircleAlert size={18}/>{catalogError}</div>}
      {inventoryError && <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><CircleAlert size={18}/>{inventoryError}</div>}

      {availability && <div className="mt-5 rounded-2xl border border-[#dfe4dc] bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><div className="text-[11px] font-bold uppercase tracking-[.16em] text-[#718071]">LIVE AVAILABILITY RESULT</div><h3 className="mt-2 text-xl font-semibold text-[#1b2922]">{chosenService?.name} · {chosenCountry?.name}</h3><p className="mt-1 text-xs text-slate-500">Updated {new Date(availability.checkedAt).toLocaleTimeString()}</p></div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#edf4ed] px-3 py-2 text-xs font-bold text-[#315b49]"><Wifi size={14}/> Live supplier check</span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[#f4f6f1] p-4"><div className="text-xs text-slate-500">Numbers currently in stock</div><div className="mt-2 text-3xl font-semibold tabular-nums text-[#244c3a]">{availability.stock.toLocaleString()}</div><div className="mt-1 text-[11px] text-slate-500">Supplier-reported stock for this selection</div></div>
          <div className="rounded-xl bg-[#f4f6f1] p-4"><div className="text-xs text-slate-500">Starting supplier price</div><div className="mt-2 text-3xl font-semibold tabular-nums text-[#244c3a]">{cheapest ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cheapest.priceUsd) : "—"}</div><div className="mt-1 text-[11px] text-slate-500">Wholesale price · USD · before El-verify fees</div></div>
        </div>
        {availability.stock > 0 && availability.pools.length > 0 ? <div className="mt-5"><div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Available supplier pools</div><div className="divide-y divide-slate-100 rounded-xl border border-slate-100">{availability.pools.map((pool) => <div key={pool.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><div><div className="font-semibold text-[#26372d]">Pool {pool.id}</div><div className="text-xs text-slate-400">SMSPool network</div></div><div className="font-semibold tabular-nums">{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(pool.priceUsd)}</div></div>)}</div></div> : <div className="mt-5 rounded-xl bg-[#f7f7f4] p-4 text-sm text-slate-600">{availability.stock === 0 ? "No numbers are currently available for this country and service. Stock changes frequently, so check another destination or try again later." : "The supplier reports stock, but has not returned a current price for this selection."}</div>}
        <div className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#47745b]"/> Stock and supplier prices are live estimates and can change before an order is placed. Checkout is not enabled from this listing yet.</div>
      </div>}

      <div className="search-foot"><span><Signal size={13}/> Country and service data sync from SMSPool.</span><span>ONE-TIME SMS ACTIVATIONS</span></div>
    </section>
  );
}
