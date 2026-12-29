const BASE = "https://api.smspool.net";

export type SmsPoolCountry = { ID: number; name: string; short_name: string; cc?: string; region?: string };
export type SmsPoolService = { ID: number; name: string; favourite?: number };
export type SmsPoolPrice = { service: number; service_name: string; country: number; country_name: string; short_name: string; pool: number; price: string };

async function readJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { accept: "application/json", ...(init?.headers || {}) },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`SMSPool ${path} returned HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

export async function getSmsPoolCatalog() {
  const [countries, services] = await Promise.all([
    readJson<SmsPoolCountry[]>("/country/retrieve_all", { next: { revalidate: 3600 } }),
    readJson<SmsPoolService[]>("/service/retrieve_all", { next: { revalidate: 3600 } }),
  ]);
  const blocked = new Set(["RU", "BY", "KP"]);
  return {
    countries: countries.filter((country) => !blocked.has(country.short_name)).sort((a, b) => a.name.localeCompare(b.name)),
    services: services.filter((service) => service.ID && service.name).sort((a, b) => a.name.localeCompare(b.name)),
    provider: "SMSPool",
  };
}

export async function getSmsPoolAvailability(countryId: number, serviceId: number) {
  const body = new URLSearchParams({ country: String(countryId), service: String(serviceId) });
  const [stock, prices] = await Promise.all([
    readJson<{ success?: number; amount?: number; message?: string }>("/sms/stock", {
      method: "POST",
      body,
      headers: { "content-type": "application/x-www-form-urlencoded" },
      cache: "no-store",
    }),
    readJson<SmsPoolPrice[]>("/request/pricing", {
      method: "POST",
      body,
      headers: { "content-type": "application/x-www-form-urlencoded" },
      cache: "no-store",
    }),
  ]);
  const validPrices = (Array.isArray(prices) ? prices : [])
    .filter((item) => Number.isFinite(Number(item.price)) && Number(item.price) > 0)
    .sort((a, b) => Number(a.price) - Number(b.price));
  return {
    stock: Math.max(0, Number(stock.amount || 0)),
    pools: validPrices.map((item) => ({
      id: item.pool,
      priceUsd: Number(item.price),
      serviceName: item.service_name,
      countryName: item.country_name,
    })),
    currency: "USD",
    checkedAt: new Date().toISOString(),
  };
}
