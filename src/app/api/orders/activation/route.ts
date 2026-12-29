import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit, sameOriginGuard } from "@/lib/security";
import { getSmsPoolAvailability, getSmsPoolCatalog, isAllowedSmsPoolCountry, isAllowedSmsPoolService, purchaseSmsPoolNumber, quoteNgn, getSmsPoolActiveOrders } from "@/lib/smspool";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function refundFailedReservation(input: { activationId: string; walletId: string; transactionId: string; amount: number; reason: string }) {
  await prisma.$transaction(async (tx) => {
    const activation = await tx.activation.findUnique({ where: { id: input.activationId } });
    if (!activation || activation.status !== "PENDING") return;
    await tx.wallet.update({ where: { id: input.walletId }, data: { balance: { increment: input.amount.toFixed(2) } } });
    await tx.walletTransaction.update({ where: { id: input.transactionId }, data: { status: "FAILED", metadata: { reason: input.reason, activationId: input.activationId } } });
    await tx.activation.update({ where: { id: input.activationId }, data: { status: "FAILED" } });
  });
}

async function reconcileUnknownSupplierOrder(input: { activationId: string; walletTxId: string; countryCode: string; serviceName: string; createdAt: Date }) {
  const activeOrders = await getSmsPoolActiveOrders();
  const candidates = (Array.isArray(activeOrders) ? activeOrders : []).filter((order) => {
    const time = order.timestamp ? new Date(order.timestamp.replace(" ", "T") + (order.timestamp.includes("Z") ? "" : "Z")).getTime() : 0;
    const age = Math.abs(input.createdAt.getTime() - time);
    return !!(order.order_code || order.order_id) &&
      String(order.short_name || "").toUpperCase() === input.countryCode.toUpperCase() &&
      String(order.service || "").toLowerCase() === input.serviceName.toLowerCase() &&
      age <= 5 * 60 * 1000;
  });
  if (candidates.length !== 1) return null;
  const order = candidates[0];
  const orderId = String(order.order_code || order.order_id);
  const expiry = Number(order.expiry || 0);
  const phone = order.phonenumber;
  if (!phone) return null;
  return prisma.$transaction(async (tx) => {
    const current = await tx.activation.findUnique({ where: { id: input.activationId } });
    if (!current || current.providerOrderId) return current;
    const smsBody = String(order.full_code || order.code || "").trim();
    const hasCode = !!smsBody && smsBody !== "0";
    await tx.activation.update({ where: { id: input.activationId }, data: {
      providerOrderId: orderId, phoneNumber: String(phone), status: hasCode || order.status === "completed" ? "COMPLETED" : "ACTIVE",
      expiresAt: expiry > 0 ? new Date(expiry * 1000) : new Date(Date.now() + Number(order.time_left || 1200) * 1000),
    } });
    if (hasCode) {
      await tx.smsMessage.upsert({
        where: { providerMessageId: `SMSPOOL-${orderId}-${smsBody.slice(0, 120)}` },
        create: { activationId: input.activationId, providerMessageId: `SMSPOOL-${orderId}-${smsBody.slice(0, 120)}`, sender: input.serviceName, body: smsBody },
        update: {},
      });
    }
    await tx.walletTransaction.update({ where: { id: input.walletTxId }, data: { status: "COMPLETED", metadata: {
      activationId: input.activationId, supplier: "SMSPool", supplierOrderId: orderId,
      supplierCostUsd: Number(order.cost || 0), recoveredAfterUncertainResponse: true,
    } } });
    return tx.activation.findUnique({ where: { id: input.activationId }, include: { country: true, service: true, messages: { orderBy: { receivedAt: "desc" } } } });
  });
}

export async function POST(request: Request) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;
  const user = await getCurrentUser();
  if (!user) return error("Sign in to buy a number.", 401);
  const limit = await rateLimit(`activation-order:${user.id}`, 8, 60 * 60 * 1000);
  if (!limit.allowed) return error("You've reached the hourly purchase limit. Try again later.", 429);

  let body: { countryId?: unknown; serviceId?: unknown; poolId?: unknown; acceptedTerms?: unknown; idempotencyKey?: unknown };
  try { body = await request.json(); } catch { return error("Invalid order details."); }
  if (body.acceptedTerms !== true) return error("Please confirm that you will use the number only for an allowed service and in line with the terms.");
  const countryId = Number(body.countryId);
  const serviceId = Number(body.serviceId);
  const poolId = Number(body.poolId);
  const idem = typeof body.idempotencyKey === "string" ? body.idempotencyKey : "";
  if (![countryId, serviceId, poolId].every((v) => Number.isSafeInteger(v) && v > 0) || idem.length < 8 || idem.length > 100) return error("Choose a valid country, service and price option.");

  const idempotencyKey = `activation:${user.id}:${idem}`;
  const existing = await prisma.walletTransaction.findUnique({ where: { idempotencyKey } });
  if (existing && typeof existing.metadata === "object" && existing.metadata && "activationId" in existing.metadata) {
    let activation = await prisma.activation.findFirst({ where: { id: String((existing.metadata as any).activationId), userId: user.id }, include: { country: true, service: true } });
    if (activation && activation.status === "PENDING" && !activation.providerOrderId) {
      try {
        const recovered = await reconcileUnknownSupplierOrder({
          activationId: activation.id, walletTxId: existing.id, countryCode: activation.country.iso2,
          serviceName: activation.service.name, createdAt: activation.createdAt,
        });
        if (recovered) activation = recovered as typeof activation;
      } catch (cause) { console.error("Could not reconcile uncertain SMSPool order", cause); }
    }
    if (activation) return NextResponse.json({ activation, repeated: true, pending: activation.status === "PENDING" });
  }

  if (!process.env.SMSPOOL_API_KEY || process.env.SMSPOOL_API_KEY_ROTATED !== "true") return error("Supplier ordering is locked until the SMSPool API key has been rotated and SMSPOOL_API_KEY_ROTATED is set to true in Railway.", 503);

  try {
    const catalog = await getSmsPoolCatalog();
    const country = catalog.countries.find((item) => item.ID === countryId);
    const service = catalog.services.find((item) => item.ID === serviceId);
    if (!country || !service || !isAllowedSmsPoolCountry(country) || !isAllowedSmsPoolService(service)) return error("This country or service is not approved for number orders.");
    const availability = await getSmsPoolAvailability(countryId, serviceId);
    if (availability.stock < 1) return error("No numbers are currently available for this selection.", 409);
    const pool = availability.pools.find((item) => item.id === poolId);
    if (!pool) return error("That price option has changed. Check availability again.", 409);

    const provider = await prisma.provider.upsert({
      where: { code: "SMSPOOL" },
      create: { name: "SMSPool", code: "SMSPOOL", isEnabled: true, apiBaseUrl: "https://api.smspool.net" },
      update: { name: "SMSPool", isEnabled: true, apiBaseUrl: "https://api.smspool.net" },
    });
    const localCountry = await prisma.country.upsert({
      where: { iso2: country.short_name },
      create: { name: country.name, iso2: country.short_name, dialCode: country.cc || null, isEnabled: true, providerId: provider.id },
      update: { name: country.name, dialCode: country.cc || null, isEnabled: true, providerId: provider.id },
    });
    const localService = await prisma.service.upsert({
      where: { code: `SMSPOOL_${service.ID}` },
      create: { name: service.name, code: `SMSPOOL_${service.ID}`, isEnabled: true, providerId: provider.id, category: "SMS verification" },
      update: { name: service.name, isEnabled: true, providerId: provider.id },
    });

    const quote = await quoteNgn(pool.priceUsd);
    const reserve = quote.amountNgn;
    const wallet = await prisma.wallet.findUnique({ where: { userId_currency: { userId: user.id, currency: "NGN" } } });
    if (!wallet) return error("Your NGN wallet is empty. Add funds before ordering.", 402);

    const activationId = randomUUID();
    const walletTxId = randomUUID();
    const reference = `ELV-ACT-${activationId}`;
    const reserved = await prisma.$transaction(async (tx) => {
      const debit = await tx.wallet.updateMany({ where: { id: wallet.id, balance: { gte: reserve.toFixed(2) } }, data: { balance: { decrement: reserve.toFixed(2) } } });
      if (debit.count !== 1) return false;
      await tx.activation.create({ data: { id: activationId, userId: user.id, providerId: provider.id, countryId: localCountry.id, serviceId: localService.id, status: "PENDING", price: reserve.toFixed(2), currency: "NGN" } });
      await tx.walletTransaction.create({ data: { id: walletTxId, userId: user.id, walletId: wallet.id, type: "PURCHASE", status: "PENDING", amount: reserve.toFixed(2), currency: "NGN", reference, idempotencyKey, description: `Number order · ${service.name} · ${country.name}`, metadata: { activationId, supplier: "SMSPool", poolId, supplierPriceUsd: pool.priceUsd, fxRate: quote.fxRate, markupPercent: quote.markupPercent } } });
      return true;
    });
    if (!reserved) return error("Your NGN wallet balance is too low for this number.", 402);

    let supplierOrder;
    try {
      supplierOrder = await purchaseSmsPoolNumber({ country: countryId, service: serviceId, pool: poolId, maxPrice: pool.priceUsd });
    } catch (cause) {
      console.error("SMSPool order response uncertain", cause);
      try {
        const recovered = await reconcileUnknownSupplierOrder({
          activationId, walletTxId, countryCode: country.short_name, serviceName: service.name, createdAt: new Date(),
        });
        if (recovered?.providerOrderId) return NextResponse.json({ activation: recovered, recovered: true, message: "Your supplier order was recovered. Your number is ready." }, { status: 201 });
      } catch (recoveryError) { console.error("SMSPool active-order reconciliation failed", recoveryError); }
      return NextResponse.json({ pending: true, activationId, message: "The supplier is taking longer than expected. Your funds are safely reserved while we confirm the order. Do not submit another purchase." }, { status: 202 });
    }

    if (supplierOrder.success !== 1 || !supplierOrder.order_id || !(supplierOrder.phonenumber || supplierOrder.number)) {
      await refundFailedReservation({ activationId, walletId: wallet.id, transactionId: walletTxId, amount: reserve, reason: supplierOrder.type || supplierOrder.message || "Supplier rejected order" });
      return error(supplierOrder.type === "OUT_OF_STOCK" ? "That number just sold out. Your wallet has been refunded." : supplierOrder.type === "BALANCE_ERROR" ? "Number supplier balance is insufficient. Your wallet has been refunded; please contact support." : "The supplier could not fulfil this order. Your wallet has been refunded.", 409);
    }

    const supplierCost = Number(supplierOrder.cost || pool.priceUsd);
    const finalAmount = Math.min(reserve, Math.ceil(supplierCost * quote.fxRate * (1 + quote.markupPercent / 100) * 100) / 100);
    const refundDifference = Math.max(0, Number((reserve - finalAmount).toFixed(2)));
    const expiresAt = supplierOrder.expiration ? new Date(Number(supplierOrder.expiration) * 1000) : new Date(Date.now() + Number(supplierOrder.expires_in || 1200) * 1000);
    const activation = await prisma.$transaction(async (tx) => {
      if (refundDifference > 0) await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: refundDifference.toFixed(2) } } });
      await tx.activation.update({ where: { id: activationId }, data: { providerOrderId: String(supplierOrder.order_id), phoneNumber: String(supplierOrder.phonenumber || supplierOrder.number), status: "ACTIVE", expiresAt, price: finalAmount.toFixed(2) } });
      await tx.walletTransaction.update({ where: { id: walletTxId }, data: { status: "COMPLETED", amount: finalAmount.toFixed(2), metadata: { activationId, supplier: "SMSPool", supplierOrderId: supplierOrder.order_id, supplierCostUsd: supplierCost, fxRate: quote.fxRate, markupPercent: quote.markupPercent, poolId } } });
      return tx.activation.findUnique({ where: { id: activationId }, include: { country: true, service: true } });
    });
    return NextResponse.json({ activation, message: "Number purchased. You can now receive the verification SMS." }, { status: 201 });
  } catch (cause) {
    console.error("Activation purchase error", cause);
    return error(cause instanceof Error ? cause.message : "Could not complete the number order.", 502);
  }
}
