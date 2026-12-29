import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({
    error: "SMS activations are not available yet. El-verify has no verified supplier inventory connected.",
    code: "SUPPLIER_NOT_CONFIGURED",
  }, { status: 503 });
}
