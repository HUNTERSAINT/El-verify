import { NextResponse } from "next/server";
import { getSmsPoolRentalCatalog } from "@/lib/smspool";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const countries = await getSmsPoolRentalCatalog();
    return NextResponse.json({ countries, currency: "NGN", orderReady: process.env.SMSPOOL_API_KEY_ROTATED === "true" && !!process.env.SMSPOOL_API_KEY, rentalPurchaseReady: process.env.SMSPOOL_RENTAL_PRICE_CAP_CONFIRMED === "true", checkedAt: new Date().toISOString() }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("SMSPool rental catalogue error", error);
    return NextResponse.json({ error: "Long-term rental options are temporarily unavailable." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
