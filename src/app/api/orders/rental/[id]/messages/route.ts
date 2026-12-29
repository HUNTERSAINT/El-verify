import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/security";
import { getSmsPoolRentalMessages, getSmsPoolRentalStatus } from "@/lib/smspool";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view your rental messages." }, { status: 401 });
  const { id } = await context.params;
  const rental = await prisma.rental.findFirst({ where: { id, userId: user.id }, include: { country: true, service: true } });
  if (!rental) return NextResponse.json({ error: "Rental not found." }, { status: 404 });
  const limit = await rateLimit(`rental-messages:${user.id}:${id}`, 10, 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Please wait before refreshing this rental." }, { status: 429 });
  if (!rental.providerOrderId) return NextResponse.json({ rental, messages: [] });

  try {
    const [statusResult, messagesResult] = await Promise.all([
      getSmsPoolRentalStatus(rental.providerOrderId),
      getSmsPoolRentalMessages(rental.providerOrderId),
    ]);
    if (statusResult.success === 1 && statusResult.status) {
      const expiry = statusResult.status.expiry ? new Date(Number(statusResult.status.expiry) * 1000) : rental.endsAt;
      await prisma.rental.update({ where: { id: rental.id }, data: {
        phoneNumber: statusResult.status.phonenumber || rental.phoneNumber,
        endsAt: expiry,
        status: expiry && expiry.getTime() <= Date.now() ? "EXPIRED" : "ACTIVE",
      } });
    }
    if (messagesResult.success === 1 && Array.isArray(messagesResult.messages)) {
      for (const message of messagesResult.messages) {
        const providerMessageId = `rental:${rental.providerOrderId}:${message.ID}`;
        const exists = await prisma.smsMessage.findUnique({ where: { providerMessageId } });
        if (!exists) {
          const parsedDate = message.timestamp ? new Date(message.timestamp.replace(" ", "T") + "Z") : new Date();
          await prisma.smsMessage.create({ data: {
            rentalId: rental.id,
            providerMessageId,
            sender: message.sender || null,
            body: String(message.message || ""),
            receivedAt: Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
          } });
        }
      }
    }
    const [updated, messages] = await Promise.all([
      prisma.rental.findUnique({ where: { id: rental.id }, include: { country: true, service: true } }),
      prisma.smsMessage.findMany({ where: { rentalId: rental.id }, orderBy: { receivedAt: "desc" } }),
    ]);
    return NextResponse.json({ rental: updated, messages });
  } catch (cause) {
    console.error("Rental message refresh failed", cause);
    return NextResponse.json({ error: "Could not refresh rental messages right now." }, { status: 502 });
  }
}
