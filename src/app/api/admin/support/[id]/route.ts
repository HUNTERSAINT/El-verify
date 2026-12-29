import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard } from "@/lib/security";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;
  const actor = await getCurrentUser();
  if (!actor || actor.role !== "ADMIN" && actor.role !== "SUPPORT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  let body: { action?: string; reply?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  if (body.action === "close" || body.action === "reopen") {
    const status = body.action === "close" ? "CLOSED" : "OPEN";
    await prisma.supportTicket.update({ where: { id }, data: { status } });
    await prisma.auditLog.create({ data: { actorId: actor.id, action: `TICKET_${status}`, targetType: "SupportTicket", targetId: id } });
    return NextResponse.json({ ok: true, status });
  }
  if (body.action === "reply") {
    const reply = typeof body.reply === "string" ? body.reply.trim().slice(0, 5000) : "";
    if (reply.length < 2) return NextResponse.json({ error: "Enter a reply." }, { status: 400 });
    const marker = `\n\n--- STAFF REPLY (${new Date().toISOString()}) ---\n`;
    const updated = await prisma.supportTicket.update({ where: { id }, data: { message: ticket.message + marker + reply, status: "IN_PROGRESS" } });
    await prisma.auditLog.create({ data: { actorId: actor.id, action: "TICKET_REPLIED", targetType: "SupportTicket", targetId: id } });
    return NextResponse.json({ ok: true, status: updated.status });
  }
  return NextResponse.json({ error: "Unknown ticket action." }, { status: 400 });
}
