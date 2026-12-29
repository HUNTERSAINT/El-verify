import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPPORT")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const [users, activations, rentals, payments, openTickets, providers] = await Promise.all([
    prisma.user.count(), prisma.activation.count(), prisma.rental.count(),
    prisma.paymentIntent.count(), prisma.supportTicket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.provider.count({ where: { isEnabled: true } }),
  ]);
  return NextResponse.json({ users, activations, rentals, payments, openTickets, enabledProviders: providers, salesEnabled: false });
}
