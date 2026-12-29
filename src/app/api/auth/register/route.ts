import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { SUPPORTED_CURRENCIES } from "@/lib/money";
import { clientAddress, rateLimit, sameOriginGuard } from "@/lib/security";

export async function POST(request: Request) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;
  try {
    const allowed = await rateLimit(`register:${clientAddress(request)}`, 5, 60 * 60 * 1000);
    if (!allowed.allowed) return NextResponse.json({ error: "Too many account registrations from this network. Try again later." }, { status: 429 });
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!name || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || password.length < 10 || password.length > 128) {
      return NextResponse.json({ error: "Enter a valid name and email. Passwords must be 10–128 characters." }, { status: 400 });
    }
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    const passwordHash = await hash(password, 12);
    const user = await prisma.user.create({
      data: { email, displayName: name, passwordHash, wallets: { create: SUPPORTED_CURRENCIES.map((currency) => ({ currency })) } },
      select: { id: true, role: true },
    });
    await createSession(user.id, user.role);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Registration failed", error);
    return NextResponse.json({ error: "Registration is temporarily unavailable. Please try again." }, { status: 500 });
  }
}
