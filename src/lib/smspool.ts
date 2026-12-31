const BASE = "https://api.smspool.net";

export type SmsPoolCountry = { ID: number; name: string; short_name: string; cc?: string; region?: string };
export type SmsPoolService = { ID: number; name: string; favourite?: number };
export type SmsPoolPrice = { service: number; service_name: string; country: number; country_name: string; short_name: string; pool: number; price: string };
export type SmsPoolRentalCountry = { ID: number; name: string; tag?: string; region?: string; pricing?: Record<string, number>; pool?: number; single_service?: string | null };

const BLOCKED_COUNTRIES = new Set(["RU", "BY", "KP", "IR", "SY", "CU", "KP"]);

async function readJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { accept: "application/json", ...(init?.headers || {}) },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`SMSPool ${path} returned HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

async function postPublic<T>(path: string, fields: Record<string, string | number>) {
  const body = new URLSearchParams(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, String(v)])));
  return readJson<T>(path, { method: "POST", body, headers: { "content-type": "application/x-www-form-urlencoded" }, cache: "no-store" });
}

async function postPrivate<T>(path: string, fields: Record<string, string | number> = {}) {
  const key = process.env.SMSPOOL_API_KEY;
  if (!key) throw new Error("SMSPool ordering is not configured.");
  const body = new URLSearchParams(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, String(v)])));
  return readJson<T>(path, { method: "POST", body, headers: { "content-type": "application/x-www-form-urlencoded", authorization: `Bearer ${key}` }, cache: "no-store" });
}

export function isAllowedSmsPoolService(service: SmsPoolService) {
  return service.ID !== 817 && !!service.name;
}

export function isAllowedSmsPoolCountry(country: SmsPoolCountry) {
  return !BLOCKED_COUNTRIES.has(country.short_name.toUpperCase());
}

export async function getSmsPoolCatalog() {
  // Fetch the provider's current catalogue on every request so the website never
  // advertises stale countries/services that SMSPool has removed.
  const [countries, services] = await Promise.all([
    readJson<SmsPoolCountry[]>("/country/retrieve_all", { cache: "no-store" }),
    readJson<SmsPoolService[]>("/service/retrieve_all", { cache: "no-store" }),
  ]);
  return {
    countries: countries.filter(isAllowedSmsPoolCountry).sort((a, b) => a.name.localeCompare(b.name)),
    services: services.filter(isAllowedSmsPoolService).sort((a, b) => a.name.localeCompare(b.name)),
    provider: "SMSPool",
  };
}

export async function getUsdToNgnRate() {
  const override = Number(process.env.USD_TO_NGN_RATE);
  if (Number.isFinite(override) && override > 0) return { rate: override, source: "El-verify configured rate" };
  const response = await fetch("https://open.er-api.com/v6/latest/USD", { next: { revalidate: 3600 }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Live NGN exchange rate is temporarily unavailable.");
  const data = await response.json();
  const rate = Number(data?.rates?.NGN);
  if (!Number.isFinite(rate) || rate <= 0) throw new Error("Live NGN exchange rate is unavailable.");
  return { rate, source: "Open Exchange Rates" };
}

function addPercent(supplierCostNgn: number, percent: number) {
  return Math.ceil(Math.round(supplierCostNgn * (100 + percent) * 1000) / 1000) / 100;
}

/** One-time numbers sell at the supplier price plus 100%, rounded up to the kobo. */
export function sellPriceNgn(supplierCostNgn: number) {
  return addPercent(supplierCostNgn, 100);
}

/** Rentals sell at the supplier price plus 50%. */
export function rentalPriceNgn(supplierCostNgn: number) {
  return addPercent(supplierCostNgn, 50);
}

export async function quoteNgn(priceUsd: number) {
  if (!Number.isFinite(priceUsd) || priceUsd <= 0) throw new Error("Supplier price is invalid.");
  const fx = await getUsdToNgnRate();
  const supplierCostNgn = Math.ceil(priceUsd * fx.rate * 100) / 100;
  const amount = sellPriceNgn(supplierCostNgn);
  const markupNgn = Math.round((amount - supplierCostNgn) * 100) / 100;
  return { amountNgn: amount, supplierCostNgn, fxRate: fx.rate, fxSource: fx.source, markupNgn };
}

export async function getSmsPoolAvailability(countryId: number, serviceId: number) {
  const catalog = await getSmsPoolCatalog();
  const country = catalog.countries.find((item) => item.ID === countryId);
  const service = catalog.services.find((item) => item.ID === serviceId);
  if (!country || !service) throw new Error("That country or service is not available in the approved supplier catalogue.");
  const [stock, prices] = await Promise.all([
    postPublic<{ success?: number; amount?: number; message?: string }>("/sms/stock", { country: countryId, service: serviceId }),
    postPublic<SmsPoolPrice[]>("/request/pricing", { country: countryId, service: serviceId }),
  ]);
  const validPrices = (Array.isArray(prices) ? prices : [])
    .filter((item) => Number.isFinite(Number(item.price)) && Number(item.price) > 0)
    .sort((a, b) => Number(a.price) - Number(b.price));
  const pools = await Promise.all(validPrices.map(async (item) => ({
    id: item.pool,
    priceUsd: Number(item.price),
    ...(await quoteNgn(Number(item.price))),
    serviceName: item.service_name,
    countryName: item.country_name,
  })));
  return {
    stock: Math.max(0, Number(stock.amount || 0)),
    pools,
    currency: "USD",
    customerCurrency: "NGN",
    checkedAt: new Date().toISOString(),
  };
}

export async function getSmsPoolRentalCatalog() {
  const result = await postPublic<{ success?: number; data?: SmsPoolRentalCountry[] }>("/rental/retrieve_all", { type: 1 });
  return (Array.isArray(result.data) ? result.data : []).filter((item) => item.ID && item.name && !/russia|belarus|north korea|iran|syria|cuba/i.test(item.name))
    .map((item) => ({ id: item.ID, name: item.name, region: item.region || "Other", pool: item.pool || null, durations: Object.keys(item.pricing || {}).map(Number).filter((n) => n > 0).sort((a, b) => a - b) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getSmsPoolRentalPricing(id: number, serviceId?: number) {
  const fields: Record<string, string | number> = { id };
  if (serviceId) fields.service = serviceId;
  const [pricing, countryResult] = await Promise.all([
    postPublic<{ pricing?: Record<string, number>; extend?: Record<string, number> }>("/rental/retrieve_pricing", fields),
    postPublic<{ success?: number; data?: SmsPoolRentalCountry[] }>("/rental/retrieve_all", { type: 1 }),
  ]);
  const country = (countryResult.data || []).find((item) => item.ID === id);
  if (!country || /russia|belarus|north korea|iran|syria|cuba/i.test(country.name)) throw new Error("This rental destination is not available.");
  // Some SMSPool responses expose the duration prices on retrieve_all rather
  // than retrieve_pricing. Use either public source so a stock lookup failure
  // cannot hide valid rental prices from the marketplace.
  const rawPrices = pricing.pricing && Object.keys(pricing.pricing).length
    ? pricing.pricing
    : country.pricing || {};
  const terms = await Promise.all(Object.entries(rawPrices).map(async ([days, price]) => {
    const numericPrice = Number(price);
    const quote = await quoteNgn(numericPrice);
    return {
      days: Number(days),
      priceUsd: numericPrice,
      amountNgn: rentalPriceNgn(quote.supplierCostNgn),
      supplierCostNgn: quote.supplierCostNgn,
      fxRate: quote.fxRate,
      fxSource: quote.fxSource,
      markupNgn: Math.round((rentalPriceNgn(quote.supplierCostNgn) - quote.supplierCostNgn) * 100) / 100,
    };
  }));
  // Stock is a separate authenticated endpoint. Keep valid public prices visible
  // if that endpoint is temporarily unavailable; -1 means stock is unverified.
  const stock = await Promise.all(terms.map(async (term) => {
    try {
      // SMSPool's rental-stock endpoint accepts the rental ID and duration.
      // A service_id is not part of its documented stock request schema.
      const result = await postPrivate<{ success?: number | string; count?: number | string; amount?: number | string; stock?: number | string }>("/rental/stock", { id, days: term.days });
      if (Number(result.success) !== 1) {
        throw new Error(`SMSPool did not confirm rental stock (success=${String(result.success ?? "missing")}).`);
      }
      const rawCount = result.count ?? result.amount ?? result.stock;
      const count = rawCount === undefined || rawCount === null || rawCount === "" ? Number.NaN : Number(rawCount);
      if (!Number.isFinite(count) || count < 0) throw new Error("SMSPool returned an invalid rental stock count.");
      return { ...term, stock: Math.floor(count) };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown stock-check error";
      console.error("SMSPool rental stock check error", { id, days: term.days, message });
      return { ...term, stock: -1 };
    }
  }));
  return { country: { id: country.ID, name: country.name }, terms: stock.filter((term) => term.days > 0 && Number.isFinite(term.priceUsd) && term.priceUsd > 0).sort((a, b) => a.days - b.days), currency: "NGN" };
}

export async function purchaseSmsPoolNumber(input: { country: number; service: number; pool: number; maxPrice: number }) {
  return postPrivate<{ success?: number; type?: string; message?: string; order_id?: string; number?: string | number; phonenumber?: string; cost?: string; expires_in?: number; expiration?: number }>("/purchase/sms", {
    country: input.country, service: input.service, pool: input.pool, max_price: input.maxPrice.toFixed(2), pricing_option: 0, activation_type: "SMS",
  });
}

export type SmsPoolActiveOrder = { timestamp?: string; cost?: string; order_code?: string; order_id?: string; phonenumber?: string; short_name?: string; service?: string; status?: string; expiry?: number; time_left?: number; code?: string; full_code?: string };

export async function getSmsPoolActiveOrders() {
  return postPrivate<SmsPoolActiveOrder[]>("/request/active");
}

export async function checkSmsPoolNumber(orderId: string) {
  return postPrivate<{ status?: number; sms?: string; full_sms?: string; expiration?: number; time_left?: number; message?: string }>("/sms/check", { orderid: orderId });
}

export async function cancelSmsPoolNumber(orderId: string) {
  return postPrivate<{ success?: number; message?: string }>("/sms/cancel", { orderid: orderId });
}

export async function getSmsPoolRentalOrder(input: { id: number; days: number; serviceId: number; maxPrice: number }) {
  if (!Number.isFinite(input.maxPrice) || input.maxPrice <= 0) throw new Error("Rental maximum supplier price is invalid.");
  return postPrivate<{ success?: number; message?: string; phonenumber?: string; days?: number; rental_code?: string; expiry?: number }>("/purchase/rental", {
    id: input.id, days: input.days, service_id: input.serviceId, max_price: input.maxPrice.toFixed(2),
  });
}

export async function refundSmsPoolRental(rentalCode: string) {
  return postPrivate<{ success?: number; message?: string; refunded?: string | number }>("/rental/refund", { rental_code: rentalCode });
}

export async function getSmsPoolRentalMessages(rentalCode: string) {
  return postPrivate<{ success?: number; messages?: { ID: number; message: string; sender?: string; timestamp?: string }[] }>("/rental/retrieve_messages", { rental_code: rentalCode });
}

export async function getSmsPoolRentalStatus(rentalCode: string) {
  return postPrivate<{ success?: number; status?: { available?: number; phonenumber?: string; expiry?: number; activeFor?: number; auto_extend?: number } }>("/rental/retrieve_status", { rental_code: rentalCode });
}
