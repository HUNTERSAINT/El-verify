import { requireUser } from "@/lib/auth";
import WalletPaymentResult from "./result-client";

export default async function WalletPaymentResultPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string }>;
}) {
  await requireUser();
  const { reference = "" } = await searchParams;
  return <WalletPaymentResult reference={reference} />;
}
