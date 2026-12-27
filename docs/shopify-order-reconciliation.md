# Shopify order reconciliation

## Deployment

Deploy the Medusa backend and run the idempotent `npx medusa exec ./src/scripts/setup-artwork-content.ts` command before activation. Configure a dedicated app for one merchant, with read access to orders and the necessary merchant-approved permissions. Keep its credentials in the backend secret store. Set `SHOPIFY_ORDER_SHOP` to the canonical myshopify.com domain and `SHOPIFY_ORDER_WEBHOOK_SECRET` to the app client secret. Optionally add future unique-artwork SKUs in `SHOPIFY_ORDER_SKUS` as a comma-separated list. The eight archived SKUs are always tracked. Set `SHOPIFY_ORDER_SYNC=enabled` only after confirming the app and store identity.

Subscribe the merchant app to these classic HTTPS webhook topics at the same backend URL `/webhooks/shopify-orders`:

- orders/create
- orders/updated
- orders/paid
- orders/fulfilled
- orders/partially_fulfilled
- orders/cancelled

The endpoint verifies HMAC using the original bytes, limits the body to 1 MiB, checks merchant and allowed topics, and stores only an order reference, update timestamp, test flag, cancellation flag, financial and fulfillment status, and tracked SKU quantities. A dedicated app secret is required because the classic HMAC covers the body, not the headers. Do not reuse the app across merchants. Configure required privacy and data retention operations before live activation. No names, contact details, addresses, tokens, raw payloads or payment details are persisted by this module.

## Reconciliation

The hourly job uses the existing backend-only Shopify Admin token and GraphQL API version 2026-10, reads up to 500 order snapshots per run and never submits a mutation. Default lookback is three days. Extend `SHOPIFY_ORDER_LOOKBACK_DAYS` up to 60 only with the approved access scope. Historical orders may require additional Shopify permissions. A run that hits its page limit or receives incomplete lines is explicitly incomplete. Inspect scheduler logs and narrow/backfill the period when necessary. A job success is not a guarantee of lifetime order coverage.

The authenticated **Shopify orders** dashboard displays the latest 200 tracked Shopify orders and compares their SKU snapshots against up to 200 recent Medusa orders. The dashboard identifies archived artworks, multi-quantity lines, possible active cross-channel overlaps and equal-timestamp inconsistencies. A partial scan is labeled. A duplicate or earlier update cannot replace a newer snapshot. A newer snapshot can supersede an equal-timestamp conflict. Shopify test orders and cancelled orders do not count toward the active overlap check.

Treat every flag as a request for human reconciliation. This module does not import Shopify orders as native Medusa orders, create refunds, ship items, modify inventory or restock after cancellation. Keep all archived SKUs unavailable and use one sales authority for future unique objects. A Shopify order must never be treated as proof of physical delivery, valid payment, or available inventory. Native Shopify and Medusa order operations remain separate until the merchant authorizes and qualifies a single source of inventory and fulfillment.

## Verification

Run the contract suite and the isolated Medusa/PostgreSQL smoke test. The tests use a generated test webhook secret, local requests, synthetic orders and mocked outbound GraphQL. Production webhook delivery, scopes, account ownership and remote API responses require separate merchant verification.
