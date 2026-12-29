import { NextResponse } from "next/server";
import { inventoryStatus } from "@/lib/marketplace";

export async function GET() {
  const status = await inventoryStatus();
  return NextResponse.json({ items: [], ...status }, { status: 200 });
}
