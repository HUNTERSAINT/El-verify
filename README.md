# El-verify

**Global Number Marketplace** — El-verify by Mazi Saint Concepts.

El-verify is a Next.js marketplace for approved one-time SMS activations and service-specific long-term number rentals, powered by SMSPool.

## Current implementation

- Next.js App Router, TypeScript, Tailwind CSS, Prisma and PostgreSQL.
- Customer registration and sign-in using bcrypt, signed HTTP-only session cookies and database-backed rate limits.
- NGN wallet funding through Paystack, with server-side payment verification and an idempotent credit ledger.
- Live SMSPool country, service, stock, price and rental catalogues. Rental purchases remain disabled until SMSPool confirms an enforceable price ceiling for the rental purchase endpoint.
- One-time activation flow and service-specific rental price discovery with NGN price conversion.
- Customer number dashboard with incoming SMS polling.
- Admin controls for customer suspension, NGN wallet adjustments, support replies and ticket closure.
- Admin activation refunds require supplier cancellation/refund confirmation and are recorded in the wallet ledger.
- Scheduled activation expiry reconciliation endpoint at `/api/cron/activation-reconcile`.
- Baseline unit tests via `npm test`.

## Environment variables

Set these on the Railway web service:

- `DATABASE_URL` — Railway PostgreSQL connection.
- `SESSION_SECRET` — random secret of at least 32 characters.
- `PAYSTACK_SECRET_KEY` and `PAYSTACK_WEBHOOK_SECRET` — Paystack credentials.
- `SMSPOOL_API_KEY` — private server-side supplier key.
- `SMSPOOL_API_KEY_ROTATED=true` — checkout guard; only set after the previous exposed key has been revoked and replaced.
- `CRON_SECRET` — bearer secret for the scheduled reconciliation endpoint.
- `APP_URL` — public application URL, used for redirects.
- Optional: `USD_TO_NGN_RATE`. One-time numbers sell at the supplier price plus 100%, rentals plus 50%.

Never put supplier or payment secrets in `NEXT_PUBLIC_*` variables or source control.

## Local development

```bash
npm install
npx prisma generate
npx prisma db push
npm run dev
```

## Checks

```bash
npm test
npm run typecheck
npm run build
npm audit
```

## Important operations

### Activation reconciliation

The route `GET /api/cron/activation-reconcile` refunds expired one-time orders only after SMSPool confirms they are refunded or successfully cancelled. It requires:

```
Authorization: Bearer $CRON_SECRET
```

Schedule this endpoint every 5 minutes using a trusted scheduler. Pending orders with no supplier reference are intentionally not refunded automatically: a supplier timeout can mean the supplier accepted the order but the response was lost. Reconcile those against SMSPool's active orders/history before using the admin's manual no-order confirmation.

### Rental refunds

Rental refund eligibility is supplier-controlled. Admins must use the supplier's rental refund process before crediting a customer; never refund an active supplier rental solely from the El-verify dashboard.

### Database migrations

An initial PostgreSQL migration is checked in at `prisma/migrations/20261229160000_init`. The production database was initially provisioned using Prisma `db push`; before enabling `prisma migrate deploy` on that existing database, verify the live schema matches the baseline and run `npx prisma migrate resolve --applied 20261229160000_init` once. On a new empty database, `npx prisma migrate deploy` applies the initial migration. Do not mark it applied on an empty database or run a second unbaselined initial migration against production.

## Admin access

Create your own account, then promote it from a trusted shell:

```bash
npm run admin:promote -- your-account@example.com
```

Do not expose the promotion command through a public API.

## Supplier compliance

Only offer services allowed by the supplier's current terms. Financial services, government and identity/KYC services, telecom providers, and other restricted categories must remain blocked. General catch-all SMS rentals are disabled to prevent receiving codes for services that were not selected.

## Brand

El-verify — Global Number Marketplace  
by Mazi Saint Concepts
