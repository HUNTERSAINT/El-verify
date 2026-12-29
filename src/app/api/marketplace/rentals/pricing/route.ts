import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSmsPoolCatalog, getSmsPoolRentalPricing, isAllowedSmsPoolService } from "@/lib/smspool";
import { rateLimit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view live rental prices." }, { status: 401 });
  const limit = await rateLimit(`rental-pricing-user:${user.id}`, 12, 60_000);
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
