import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { clientAddress, rateLimit, sameOriginGuard } from "@/lib/security";

export async function POST(request: Request) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
    const ip = clientAddress(request);
    const accountKey = "login-account:" + ip + ":" + email.slice(0, 180);
    const [ipLimit, accountLimit] = await Promise.all([
      rateLimit("login-ip:" + ip, 30, 15 * 60 * 1000),
      rateLimit(accountKey, 8, 15 * 60 * 1000),
    ]);
    if (!ipLimit.allowed || !accountLimit.allowed) return NextResponse.json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, { status: 429 });
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive || !(await compare(password, user.passwordHash))) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    await createSession(user.id, user.role);
    return NextResponse.json({ ok: true, redirectTo: user.role === "ADMIN" || user.role === "SUPPORT" ? "/admin" : "/dashboard" });
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ error: "Sign-in is temporarily unavailable. Please try again." }, { status: 500 });
  }
}
