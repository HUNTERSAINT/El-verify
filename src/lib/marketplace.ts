import { prisma } from "@/lib/prisma";

/**
 * Supplier adapters must implement this contract and be tested against the
 * supplier's live API before isEnabled is switched on in production.
 */
export type InventoryQuery = { country: string; service: string; kind: "activation" | "rental" };
export type InventoryItem = {
  providerId: string;
  providerReference: string;
  phoneNumber?: string;
  country: string;
  service: string;
  price: string;
  currency: string;
  durationHours?: number;
};

export interface NumberSupplier {
  code: string;
  searchInventory(query: InventoryQuery): Promise<InventoryItem[]>;
  reserve(item: InventoryItem, idempotencyKey: string): Promise<{ providerOrderId: string; phoneNumber: string }>;
  release(providerOrderId: string): Promise<void>;
}

export async function getEnabledSupplierCount() {
  return prisma.provider.count({ where: { isEnabled: true } });
}

export async function inventoryStatus() {
  const enabledProviders = await getEnabledSupplierCount();
  return {
    connected: enabledProviders > 0,
    enabledProviders,
    salesEnabled: false,
    message: enabledProviders
      ? "A provider is enabled, but live inventory is held until its adapter passes a production verification."
      : "No authorized number supplier is connected. Live stock and prices are unavailable.",
  };
}
