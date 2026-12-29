import { NextResponse } from "next/server";
import { clearSession } from "@/lib/auth";

export async function POST(request: Request) {
  await clearSession();
  const configured = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  let destination: URL;
  if (configured) destination = new URL("/login", configured);
  else {
    const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
    const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    destination = host ? new URL("/login", `${protocol}://${host}`) : new URL("/login", request.url);
  }
  return NextResponse.redirect(destination, 303);
}
