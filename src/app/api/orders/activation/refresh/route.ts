import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSmsPoolActiveOrders } from "@/lib/smspool";
import { rateLimit, sameOriginGuard } from "@/lib/security";

export async function POST(request: Request) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const limit = await rateLimit(`activation-refresh:${user.id}`, 20, 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Refresh limit reached. Wait a moment." }, { status: 429 });
  try {
    const [orders, active] = await Promise.all([
      prisma.activation.findMany({
        where: { userId: user.id, status: { in: ["ACTIVE", "PENDING"] }, providerOrderId: { not: null } },
        include: { country: true, service: true },
      }),
      getSmsPoolActiveOrders(),
    ]);
    const activeList = Array.isArray(active) ? active : [];
    const updated = await Promise.all(orders.map(async (activation) => {
      const match = activeList.find((item) => String(item.order_code || item.order_id || "") === activation.providerOrderId);
      if (!match) return prisma.activation.findUnique({ where: { id: activation.id }, include: { country: true, service: true, messages: { orderBy: { receivedAt: "desc" } } } });
      const code = String(match.full_code || match.code || "").trim();
      const hasCode = !!code && code !== "0";
      const expiry = Number(match.expiry || 0);
      const saved = await prisma.$transaction(async (tx) => {
        const data: { phoneNumber?: string; status?: "ACTIVE" | "COMPLETED"; expiresAt?: Date } = {};
        if (match.phonenumber) data.phoneNumber = String(match.phonenumber);
        data.status = hasCode ? "COMPLETED" : "ACTIVE";
        if (expiry > 0) data.expiresAt = new Date(expiry * 1000);
        const result = await tx.activation.update({ where: { id: activation.id }, data, include: { country: true, service: true } });
        if (hasCode) {
          const providerMessageId = `SMSPOOL-${activation.providerOrderId}-${code.slice(0, 120)}`;
          await tx.smsMessage.upsert({
            where: { providerMessageId },
            create: { activationId: activation.id, providerMessageId, sender: activation.service.name, body: code },
            update: {},
          });
        }
        return tx.activation.findUnique({ where: { id: activation.id }, include: { country: true, service: true, messages: { orderBy: { receivedAt: "desc" } } } });
      });
      return saved || activation;
    }));
    return NextResponse.json({ activations: updated.filter(Boolean) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Bulk activation refresh failed", error);
    return NextResponse.json({ error: "Could not refresh activations right now." }, { status: 502 });
  }
}
