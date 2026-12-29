import { NextResponse } from "next/server";
import { getSmsPoolAvailability, getSmsPoolCatalog } from "@/lib/smspool";
import { clientAddress, rateLimit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limit = await rateLimit(`marketplace-inventory:${clientAddress(request)}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many stock checks. Please wait a minute and try again." }, { status: 429 });
  }

  const url = new URL(request.url);
  const country = Number(url.searchParams.get("country"));
  const service = Number(url.searchParams.get("service"));
  if (!Number.isSafeInteger(country) || country <= 0 || !Number.isSafeInteger(service) || service <= 0) {
    return NextResponse.json({ error: "Choose a valid country and service." }, { status: 400 });
  }
  try {
    const catalog = await getSmsPoolCatalog();
    if (!catalog.countries.some((item) => item.ID === country) || !catalog.services.some((item) => item.ID === service)) {
      return NextResponse.json({ error: "That country or service is not available in the approved supplier catalogue." }, { status: 400 });
    }
    const availability = await getSmsPoolAvailability(country, service);
    return NextResponse.json(availability, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("SMSPool inventory error", error);
    return NextResponse.json({ error: "Could not check live stock. Please try again." }, { status: 502 });
  }
}
