const appUrl = process.env.APP_URL?.replace(/\/+$/, "");
const cronSecret = process.env.CRON_SECRET;

if (!appUrl || !cronSecret) {
  console.error("Activation reconciliation requires APP_URL and CRON_SECRET.");
  process.exit(1);
}

try {
  const response = await fetch(`${appUrl}/api/cron/activation-reconcile`, {
    method: "GET",
    headers: { authorization: `Bearer ${cronSecret}`, accept: "application/json" },
    signal: AbortSignal.timeout(55_000),
    cache: "no-store",
  });
  const body = await response.text();
  console.log(`Activation reconciliation: HTTP ${response.status} ${body.slice(0, 2000)}`);
  if (!response.ok) process.exitCode = 1;
} catch (error) {
  console.error("Activation reconciliation request failed:", error);
  process.exitCode = 1;
}
