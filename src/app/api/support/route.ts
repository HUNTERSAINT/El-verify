import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    const subject = typeof body.subject === "string" ? body.subject.trim().slice(0, 120) : "";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 5000) : "";
    if (subject.length < 4 || message.length < 10) return NextResponse.json({ error: "Enter a subject and a message of at least 10 characters." }, { status: 400 });
    const ticket = await prisma.supportTicket.create({ data: { userId: user.id, subject, message }, select: { id: true, status: true, createdAt: true } });
    return NextResponse.json({ ok: true, ticket }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create support ticket right now." }, { status: 500 });
  }
}
