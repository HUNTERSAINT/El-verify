import { NextResponse } from "next/server";
import { getSmsPoolCatalog } from "@/lib/smspool";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const catalog = await getSmsPoolCatalog();
    return NextResponse.json(catalog, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (error) {
    console.error("SMSPool catalog error", error);
    return NextResponse.json({ error: "Live number catalogue is temporarily unavailable." }, { status: 502 });
  }
}
