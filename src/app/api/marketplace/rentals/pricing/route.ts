import { NextResponse } from "next/server";
import { getSmsPoolCatalog, getSmsPoolRentalPricing, isAllowedSmsPoolService } from "@/lib/smspool";
import { clientAddress, rateLimit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  // Pricing is read-only supplier data, so visitors can compare rentals before creating an account.
  // Rate-limit by the trusted client address instead of requiring a signed-in user.
  const limit = await rateLimit(`rental-pricing-ip:${clientAddress(request)}`, 20, 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Too many pricing checks. Wait a moment." }, { status: 429 });
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  const serviceId = Number(url.searchParams.get("service"));
  if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(serviceId) || serviceId <= 0) {
    return NextResponse.json({ error: "Choose a valid rental destination and approved service." }, { status: 400 });
  }
  try {
    const catalog = await getSmsPoolCatalog();
    if (!catalog.services.some((service) => service.ID === serviceId && isAllowedSmsPoolService(service))) {
      return NextResponse.json({ error: "That service is not approved for number rentals." }, { status: 400 });
    }
    const pricing = await getSmsPoolRentalPricing(id, serviceId);
    return NextResponse.json(pricing, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("SMSPool rental pricing error", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load rental prices." }, { status: 502 });
  }
}
