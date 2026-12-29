import { NextResponse } from "next/server";
import { getSmsPoolCatalog } from "@/lib/smspool";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const catalog = await getSmsPoolCatalog();
    return NextResponse.json({ ...catalog, orderReady: process.env.SMSPOOL_API_KEY_ROTATED === "true" && !!process.env.SMSPOOL_API_KEY }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("SMSPool catalog error", error);
    return NextResponse.json({ error: "Live number catalogue is temporarily unavailable." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
