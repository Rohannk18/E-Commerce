# CommerceFlow engineering review

Reviewed local source from Rohannk18/E-Commerce at c5e2e69. Scope includes the main storefront, API, database schema, seed, dependencies and checkout tests. No live deployment or customer data was accessed. Severity reflects potential impact. This is a focused code review, not a certification or exhaustive penetration test.

## Findings addressed

| Priority | Original behavior | Change and evidence |
|---|---|---|
| Critical | Public signup accepted an administrator role. Demo logins exposed shared passwords. | The API assigns CUSTOMER, demo shortcuts are removed and seed requires new passwords. The test requests ADMIN and verifies CUSTOMER. |
| Critical | Simulated card and UPI success could mark an order paid. The web client could silently use a local database when the API failed. | Removed simulation, card collection and local fallback. Only COD is accepted. Receipt checks signed-in order history. Tests verify UPI rejection and pending payment. |
| High | Checkout read the cart before its transaction. Repeated requests could consume inventory twice. Cancellation also relied on earlier status. | Conditional cart deletion, price and availability checks and conditional status updates roll back stale operations. Parallel checkout and cancellation tests verify one order and exactly two stock movements. |
| High | A fixed JWT fallback, browser-readable tokens and permissive development origins were unsuitable for production. | Production configuration checks, HttpOnly cookies, origin checks, authentication throttling and generic server errors. |
| High | Seed cleared business data and reused known passwords. | Removed bulk deletion. Seed refuses populated databases and production mode. Verified a fresh seed on a separate SQLite file. |
| High | The admin form substituted ten units for zero stock and a default price for invalid input. | Removed substitutions. Server validates price and quantity and checks product versions during updates. Test covers negative price and zero stock. |
| Medium | Public product queries could include inactive entries. | Restricted status overrides to authenticated admins and checked item detail visibility. Tests cover both routes. |
| Medium | Search could display stale responses or report an outage as no matches. | Latest request wins. Retry controls distinguish errors from empty results. |
| Dependency | Initial runtime audit returned seven findings. | Updated dependencies including Express 5, Router 7 and Vite 7. Fresh npm ci reported zero known findings for the resolved versions at review time. |

## Before accepting real orders

1. **Existing installations** — Back up the database. Rotate the signing key, disable legacy demo accounts, review every admin grant and reconcile historic simulated payments with actual settlement records. Clear legacy browser demo storage on managed devices. Code changes cannot invalidate exposed passwords or correct old orders.
2. **Payment and fulfilment** — Delivery currently marks COD paid. Separate proof of collection from delivery, handle refused shipments and reconcile cash. For online payments, integrate hosted checkout and signed, replay-safe settlement events with refunds. Decide taxes, invoices, shipping zones and return policy.
3. **Data integrity** — SQLite and Float monetary columns remain. Move money to integer paise with a reconciled migration, add database constraints and versioned migrations, and test backup recovery. Add durable checkout idempotency keys to recover the original receipt after uncertain network outcomes. Test simultaneous cart edits, restocks and competing buyers under load.
4. **Identity and operations** — Add admin MFA, password recovery, revocable sessions, central rate limits and carefully scoped proxy trust. Current limits are in-process. Validate all remaining admin and query payloads, review third-party image hosting and implement privacy retention rules. Add redacted monitoring and alerts.
5. **Release testing** — The local integration suite covers key registration, product visibility, cross-account order access, cart validation, checkout, cancellation and stock paths. Full browser, mobile, accessibility, load, disaster recovery and real courier tests remain outstanding. The Express runtime was upgraded while its existing TypeScript definitions remain on 4.x. Align those before extending API types.

## Storefront changes

The home page features live catalogue items. Shoppers can compare up to three products across results by description, price and availability. Selections last while the catalogue page is mounted. Checkout uses address autofill and Indian mobile and PIN validation. No production provider, hosting account or outbound messaging service was configured.
