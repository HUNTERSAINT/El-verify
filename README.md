# El-verify

**Global Number Marketplace** by Mazi Saint Concepts.

El-verify is a global marketplace concept for authorized one-time SMS activations and long-term virtual number rentals. Supplier inventory and supported services must be verified before live sales are enabled.

## Stack
- Next.js App Router, TypeScript
- Tailwind CSS
- PostgreSQL with Prisma
- Railway for application/database hosting

## Getting started
1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL`.
4. Run `npm run dev`.

The first commit establishes the product UI and data-model foundation. Authentication, provider APIs, payments and production controls are intentionally not represented as live until implemented and tested.

## Product safeguards
- Only integrate authorized telecom/SMS suppliers.
- Display availability from verified provider inventory, never assumed coverage.
- Keep currency balances separate and use an auditable wallet ledger.
- Verify payment webhooks and make all financial/order operations idempotent.
- Apply provider terms, local telecom rules, privacy requirements and abuse controls.

## Brand
El-verify — Global Number Marketplace  
by Mazi Saint Concepts
