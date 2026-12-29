import { NextResponse } from "next/server";
import { getSmsPoolAvailability } from "@/lib/smspool";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const country = Number(url.searchParams.get("country"));
  const service = Number(url.searchParams.get("service"));
  if (!Number.isSafeInteger(country) || country <= 0 || !Number.isSafeInteger(service) || service <= 0) {
    return NextResponse.json({ error: "Choose a valid country and service." }, { status: 400 });
  }
  try {
    const availability = await getSmsPoolAvailability(country, service);
    return NextResponse.json(availability, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("SMSPool inventory error", error);
    return NextResponse.json({ error: "Could not check live stock. Please try again." }, { status: 502 });
  }
}
