# CommerceFlow

Electronics storefront with React, Vite, Express, Prisma and SQLite. This release supports Indian addresses, INR and cash on delivery. Read [the review](REVIEW.md) before deploying or upgrading an existing installation.

## Local setup

Use Node 24 and npm. From the repository root in PowerShell, on a new checkout only, run

```powershell
npm.cmd ci
Copy-Item .env.example .env
if (!(Test-Path prisma/dev.db)) { New-Item -ItemType File prisma/dev.db }
npm.cmd run db:push
$env:SEED_ADMIN_PASSWORD = [guid]::NewGuid().ToString()
$env:SEED_CUSTOMER_PASSWORD = [guid]::NewGuid().ToString()
npm.cmd run db:seed
npm.cmd run dev:api
```

In a second terminal run `npm.cmd run dev:web`. Open http://localhost:5173. Register a customer or sign in as admin@commerceflow.com using the generated SEED_ADMIN_PASSWORD from the first terminal. Keep that value private. Seed runs only on an empty development database and adds sample users, products and an order. Restarting the API expires development sessions when JWT_SECRET is blank.

## Validation

Run `npm run check` for both TypeScript projects, the isolated database integration test and the production storefront build. Run `npm audit` for dependency checks. The test creates a unique temporary database inside prisma and does not use the configured store database.

## Hosting

Serve apps/web/dist and forward /api to the Express service before applying the SPA rewrite. The included static host configurations alone cannot run the store. The development Vite proxy forwards to port 5000. For a separate same-site API host, set VITE_API_URL at web build time including /api. Configure NODE_ENV=production, a unique random JWT_SECRET of at least 32 characters, FRONTEND_URL as the exact HTTPS storefront origin without trailing slash, and a persistent DATABASE_URL. Start the API with npm --prefix apps/api start after installing the full workspace including tsx. Use an HTTPS reverse proxy. Configure rate limiting for your actual proxy topology before opening access.

## API changes

Login and registration now set an HttpOnly cookie. Send requests with credentials. Registration always creates a customer. Use GET /api/cart before checkout. POST /api/orders/checkout expects the six shipping fields, payment_method COD, expected_total and expected_items containing the cart row id, quantity and unit price for each item. After a conflict, reload the cart and ask the shopper to review it. If a response is lost, check order history before resubmitting.

## Netlify publication

The public portfolio URL is https://ecommerce187.netlify.app/. Deploy from main with the repository root as base and the build settings in netlify.toml. The Netlify build generates a PostgreSQL client in the build environment, compiles Express and publishes the web bundle. Run this build in an isolated checkout. Normal local development uses SQLite.

The migration directory creates the schema, a persistent signing key and starter inventory only. No local identities or transactions are transferred. A private JWT_SECRET function environment variable can override the generated key. Keep secrets out of VITE_ variables. The first store administrator must be provisioned by a trusted operator after verifying account ownership. Never promote an account based solely on its email address.
