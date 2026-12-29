# El-verify

**Global Number Marketplace** by Mazi Saint Concepts.

El-verify is a Next.js marketplace for authorized one-time SMS activations and longer-term number rentals. The product is designed for separate NGN, USD, GBP and EUR wallet balances.

## Implemented foundation

- Next.js App Router, TypeScript and Tailwind CSS.
- Prisma/PostgreSQL data model for users, wallets, ledger entries, providers, countries, services, activations, rentals, SMS messages, payment intents, support tickets and audit logs.
- Customer registration and sign-in using bcrypt password hashing and signed HTTP-only session cookies.
- Customer dashboard with wallet balances, order summaries and wallet ledger history.
- Protected admin overview and operational counts.
- Authenticated wallet and support APIs.
- Purchase and deposit endpoints deliberately return a disabled response until integrations are verified.
- Provider adapter contract and live-inventory status endpoint.

## Required environment

Set these on Railway for the web service:

- `DATABASE_URL` — reference the Railway Postgres service.
- `SESSION_SECRET` — unique random secret, at least 32 characters.

Never put provider or payment secrets in browser-visible `NEXT_PUBLIC_*` variables.

## Local development

```bash
npm install
npx prisma generate
npx prisma db push
npm run dev
```

For production, review schema changes and use checked-in Prisma migrations before a mature public launch. The first deployment can use `prisma db push` to create the initial schema on the empty Railway database.

## Admin access

1. Create your own account through the registration page.
2. From a trusted server shell with `DATABASE_URL` configured, run:

```bash
npm run admin:promote -- your-account@example.com
```

3. Sign out and sign in again. The account will open `/admin`.

Do not expose the promotion command through a public API.

## Integrations still required before launch

### Number suppliers

Implement and test a supplier adapter in `src/lib/marketplace.ts` for an authorized provider. It must support inventory search, reservation, cancellation/release, status polling and inbound SMS delivery. Validate supplier terms, number ownership/coverage, permitted services, country restrictions and webhook signatures. Do not enable a provider merely by adding credentials.

### Payments and wallets

Implement Paystack/Flutterwave (or another supported gateway) with signed webhook verification, provider-reference uniqueness, idempotency, currency-specific wallet ledgers, refunds and reconciliation. NGN, USD, GBP and EUR balances must remain separate unless a transparent conversion is explicitly performed. Never credit a wallet from a browser redirect alone.

### Launch controls

- Keep sales disabled until provider and payment integrations pass end-to-end tests.
- Add email verification, password reset, rate limits, CSRF/origin controls for state-changing endpoints, abuse monitoring, retention/deletion workflows and operational alerts before public launch.
- Review applicable Nigerian and destination-country telecom, consumer-protection, privacy and payment rules.
- Publish only supplier-confirmed country/service availability and current prices.

## Brand

El-verify — Global Number Marketplace  
by Mazi Saint Concepts
