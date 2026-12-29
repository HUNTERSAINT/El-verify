import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit, sameOriginGuard } from "@/lib/security";
import { getSmsPoolCatalog, getSmsPoolRentalPricing, getSmsPoolRentalOrder, isAllowedSmsPoolService } from "@/lib/smspool";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function error(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }

export async function POST(request: Request) {
  const originError = sameOriginGuard(request);
  if (originError) return originError;
  const user = await getCurrentUser();
  if (!user) return error("Sign in to rent a number.", 401);
  const limit = await rateLimit(`rental-order:${user.id}`, 4, 60 * 60 * 1000);
  if (!limit.allowed) return error("You've reached the hourly rental limit. Try again later.", 429);

  let body: { countryId?: unknown; days?: unknown; serviceId?: unknown; acceptedTerms?: unknown; idempotencyKey?: unknown };
  try { body = await request.json(); } catch { return error("Invalid rental details."); }
  if (body.acceptedTerms !== true) return error("Please confirm that you will use the rental only for allowed purposes.");
  const countryId = Number(body.countryId);
  const days = Number(body.days);
  const serviceId = body.serviceId ? Number(body.serviceId) : undefined;
  const idem = typeof body.idempotencyKey === "string" ? body.idempotencyKey : "";
  if (!Number.isSafeInteger(countryId) || countryId <= 0 || !Number.isSafeInteger(days) || days <= 0 || (serviceId !== undefined && (!Number.isSafeInteger(serviceId) || serviceId <= 0)) || idem.length < 8 || idem.length > 100) return error("Choose a valid destination, duration and service.");

  const idempotencyKey = `rental:${user.id}:${idem}`;
  const existing = await prisma.walletTransaction.findUnique({ where: { idempotencyKey } });
  if (existing && typeof existing.metadata === "object" && existing.metadata && "rentalId" in existing.metadata) {
    const rental = await prisma.rental.findFirst({ where: { id: String((existing.metadata as any).rentalId), userId: user.id }, include: { country: true, service: true } });
    if (rental) return NextResponse.json({ rental, repeated: true });
  }
  if (!process.env.SMSPOOL_API_KEY || process.env.SMSPOOL_API_KEY_ROTATED !== "true") return error("Supplier ordering is locked until the SMSPool API key has been rotated and SMSPOOL_API_KEY_ROTATED is set to true in Railway.", 503);

  try {
    const catalog = await getSmsPoolRentalPricing(countryId, serviceId);
    const term = catalog.terms.find((item) => item.days === days);
    if (!term || term.stock < 1) return error("No rental numbers are currently available for that duration.", 409);
    let selectedService: { ID: number; name: string } | undefined;
    if (serviceId) {
      const services = await getSmsPoolCatalog();
      selectedService = services.services.find((item) => item.ID === serviceId);
      if (!selectedService || !isAllowedSmsPoolService(selectedService)) return error("That service is not approved for number rentals.");
    }

    const provider = await prisma.provider.upsert({
      where: { code: "SMSPOOL" },
      create: { name: "SMSPool", code: "SMSPOOL", isEnabled: true, apiBaseUrl: "https://api.smspool.net" },
      update: { name: "SMSPool", isEnabled: true, apiBaseUrl: "https://api.smspool.net" },
    });
    const localCountry = await prisma.country.upsert({
      where: { iso2: `RENTAL_${countryId}` },
      create: { name: catalog.country.name, iso2: `RENTAL_${countryId}`, isEnabled: true, providerId: provider.id },
      update: { name: catalog.country.name, isEnabled: true, providerId: provider.id },
    });
    const localService = selectedService
      ? await prisma.service.upsert({
          where: { code: `SMSPOOL_${selectedService.ID}` },
          create: { name: selectedService.name, code: `SMSPOOL_${selectedService.ID}`, isEnabled: true, providerId: provider.id, category: "SMS rental" },
          update: { name: selectedService.name, isEnabled: true, providerId: provider.id },
        })
      : await prisma.service.upsert({
          where: { code: "SMSPOOL_RENTAL_GENERAL" },
          create: { name: "General incoming SMS", code: "SMSPOOL_RENTAL_GENERAL", isEnabled: true, providerId: provider.id, category: "SMS rental" },
          update: { isEnabled: true, providerId: provider.id },
        });

    const reserve = term.amountNgn;
    const wallet = await prisma.wallet.findUnique({ where: { userId_currency: { userId: user.id, currency: "NGN" } } });
    if (!wallet) return error("Your NGN wallet is empty. Add funds before renting a number.", 402);
    const rentalId = randomUUID();
    const walletTxId = randomUUID();
    const reference = `ELV-RENT-${rentalId}`;
    const reserved = await prisma.$transaction(async (tx) => {
      const debit = await tx.wallet.updateMany({ where: { id: wallet.id, balance: { gte: reserve.toFixed(2) } }, data: { balance: { decrement: reserve.toFixed(2) } } });
      if (debit.count !== 1) return false;
      await tx.rental.create({ data: { id: rentalId, userId: user.id, providerId: provider.id, countryId: localCountry.id, serviceId: localService.id, status: "PENDING", price: reserve.toFixed(2), currency: "NGN" } });
      await tx.walletTransaction.create({ data: { id: walletTxId, userId: user.id, walletId: wallet.id, type: "RENTAL", status: "PENDING", amount: reserve.toFixed(2), currency: "NGN", reference, idempotencyKey, description: `Number rental · ${catalog.country.name} · ${days} days`, metadata: { rentalId, supplier: "SMSPool", supplierPriceUsd: term.priceUsd, fxRate: term.fxRate, markupPercent: term.markupPercent, days, serviceId: serviceId || null } } });
      return true;
    });
    if (!reserved) return error("Your NGN wallet balance is too low for this rental.", 402);

    let supplierOrder;
    try {
      supplierOrder = await getSmsPoolRentalOrder({ id: countryId, days, serviceId });
    } catch (cause) {
      console.error("SMSPool rental response uncertain", cause);
      return NextResponse.json({ pending: true, rentalId, message: "The supplier is taking longer than expected. Your funds are reserved while we confirm the rental. Do not submit another order." }, { status: 202 });
    }
    if (supplierOrder.success !== 1 || !supplierOrder.rental_code || !supplierOrder.phonenumber) {
      await prisma.$transaction(async (tx) => {
        await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: reserve.toFixed(2) } } });
        await tx.walletTransaction.update({ where: { id: walletTxId }, data: { status: "FAILED", metadata: { rentalId, supplierError: supplierOrder.message || "Supplier rejected rental" } } });
        await tx.rental.update({ where: { id: rentalId }, data: { status: "FAILED" } });
      });
      return error("The supplier could not fulfil this rental. Your wallet has been refunded.", 409);
    }
    const endsAt = supplierOrder.expiry ? new Date(Number(supplierOrder.expiry) * 1000) : new Date(Date.now() + days * 86400000);
    const rental = await prisma.$transaction(async (tx) => {
      await tx.rental.update({ where: { id: rentalId }, data: { providerOrderId: String(supplierOrder.rental_code), phoneNumber: String(supplierOrder.phonenumber), status: "ACTIVE", startsAt: new Date(), endsAt } });
      await tx.walletTransaction.update({ where: { id: walletTxId }, data: { status: "COMPLETED", metadata: { rentalId, supplier: "SMSPool", supplierRentalCode: supplierOrder.rental_code, supplierPriceUsd: term.priceUsd, fxRate: term.fxRate, markupPercent: term.markupPercent, days, serviceId: serviceId || null } } });
      return tx.rental.findUnique({ where: { id: rentalId }, include: { country: true, service: true } });
    });
    return NextResponse.json({ rental, message: "Your number rental is active. You can now receive SMS messages." }, { status: 201 });
  } catch (cause) {
    console.error("Rental purchase error", cause);
    return error(cause instanceof Error ? cause.message : "Could not complete the rental.", 502);
  }
}
