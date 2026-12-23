# Inventory mirror and order history

This operator command reads one Medusa warehouse and compares the available quantity of each mapped work with one Shopify location. Shopify must remain a draft channel. The public site stays in reservation mode. Nothing runs automatically on install or at storefront load.

## Merchant setup

1. Confirm Medusa is the only inventory authority. Confirm each SKU represents one physical work and corresponds to exactly one tracked variant with no backorders. Run the independent price, freshness and channel checks in `scripts/reconcile-inventory.mjs` with current merchant exports.
2. Keep the approved mapping outside Git and the public site. Set `SHOPIFY_MAPPING_PATH` to the absolute path of a JSON object with the following fields.

| Field | Required value |
| --- | --- |
| shop | Exact approved store hostname under myshopify.com |
| sourceLocation | Medusa stock location ID |
| locationId | Shopify location GraphQL ID |
| variants | Array of 1–250 objects with unique sku, variantId and itemId fields. Both IDs are Shopify global IDs. |

3. Store the Shopify Admin API access token only in the backend secret manager as `SHOPIFY_ADMIN_TOKEN`. Grant product and inventory reads. Write access is needed only for approved updates. Keep the merchant mapping under separate access controls. Ensure no concurrent publication, stock transfers or manual edits during a run.
4. From the configured Medusa backend run `npm exec -- medusa exec ./src/scripts/sync-shopify-drafts.ts` with `SHOPIFY_MIRROR_MODE=preview`. Inspect the planned quantities, each warehouse and the merchant identity before enabling writes. The isolated test profile refuses this command.
5. For an approved run only, set the mode to `apply` and run the same command once. Restore preview immediately afterwards. No scheduler is installed.

## Controls and recovery

The Shopify adapter targets Admin GraphQL 2026-10. It checks the variant, SKU, inventory item, draft status, location, tracking, backorder policy and existing allocations. It recalculates Medusa availability from stocked and reserved units. It rechecks proposed changes before submitting one batch with a per-operation idempotency key and the observed quantities as compare-and-swap conditions. It then reads both systems again. It never publishes a product, transfers an order or writes Medusa inventory.

There is no cross-platform transaction. A successful response proves a point-in-time comparison only. An error after a write can mean the update already happened. Stop, inspect the merchant records, refresh both snapshots and rerun preview. Never blindly replay a write. No automatic rollback or real-time stock guarantee is provided.

## Verification

Run the isolated backend build and Store API check from `tests/qualification` with `npm run backend`. Then run `node --test tests/commerce-contract.test.mjs tests/inventory-reconcile.test.mjs tests/inventory-mirror.test.cjs` at the repository root. The mirror tests use an injected Shopify transport with no store traffic. A merchant staging run is still required.

The isolated test registers two synthetic customers, checks that only the owner can list the new order, signs out and verifies the canceled order. The browser client clears order history on page exit and rejects login responses from earlier sessions. It checks page offsets, counts and duplicate order IDs. Histories over 10,000 rows require a dedicated paginated view.

[Shopify inventorySetQuantities](https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/inventorySetQuantities) · [InventoryItem](https://shopify.dev/docs/api/admin-graphql/2026-10/objects/InventoryItem)

From the installed qualification directory run `node account-e2e.mjs` to check two account pages and the removal of customer data on page exit in a mobile RTL browser. This browser test serves local response fixtures. It does not contact a merchant or process payments.
