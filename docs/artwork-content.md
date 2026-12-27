# Artwork catalog operations

## Published archive

The eight artworks in the December collection remain readable. The public configuration lists their IDs as sold out. React has zero stock. The Liquid templates block archived SKUs and Medusa rejects those SKUs at cart and completion validation. These are storefront and application rules. They do not update a remote merchant's inventory. Reconcile tracked stock and existing reservations with the merchant before enabling another sales channel.

## Staff workflow

After the usual Medusa database migrations, run `npx medusa exec ./src/scripts/setup-artwork-content.ts` from medusa-backend. It creates the content table and inserts missing records without replacing existing edits. Build and start Medusa with its standard authenticated admin on the same origin. Sign in as a store user and open **Artwork media**. Paste the Instagram Reel permalink, a YouTube watch or share URL, or the TikTok video URL under the matching SKU. Save only after checking the preview source, rights and identity of the object. Leave absent links blank. The editor checks the revision before saving. Reload after a conflict.

| ID | SKU | Artwork |
| --- | --- | --- |
| q1 | DE-Q-1690 | Copper and figs |
| q2 | DE-Q-1855 | Salento sunset |
| m1 | DE-M-1750 | Inlaid chest of drawers |
| m2 | DE-M-1820 | Gilded console |
| s1 | DE-S-1670 | Lecce limestone bust |
| s2 | DE-S-1790 | Carrara marble bust |
| o1 | DE-O-1965 | Murano lamp |
| o2 | DE-O-1780 | Candlesticks and clock |

Add reviews with their original text, language and permitted display name. Choose no rating for an unscored testimonial. The editor publishes only staff-curated quotations. It does not collect reviews from customers or verify their purchases. Delete a quotation and publish to withdraw it. The public projection excludes suggestion URLs and administrator identities.

Set the public Medusa origin and publishable key in assets/commerce-config.js to read the content endpoint independently of checkout activation. With no connection, the static site reads assets/artwork-content.json and React bundles it. For static editing, repository maintainers may edit that JSON by SKU ID, using instagram, youtube and tiktok fields with canonical public URLs. Each entry can include a reviews array with author, text, lang and rating (0–5). Never place credentials, private messages or unpublished reviews in that file. Rebuild React after a static change. Refresh the browser to reload the content.

## Scheduled discovery

Set ARTWORK_SYNC to enabled on the backend scheduler only after setup. Credentials belong in the merchant's secret store. The job runs hourly at minute 17. Provide YOUTUBE_ACCESS_TOKEN and YOUTUBE_UPLOADS_PLAYLIST, INSTAGRAM_ACCESS_TOKEN and INSTAGRAM_API_VERSION, or TIKTOK_ACCESS_TOKEN for authorized channels. Expiring tokens must be renewed by the operator. One recent page is checked per platform (50, 50 and 20 entries respectively). Include one exact SKU such as DE-Q-1690 or its hashtag form #DEQ1690 in a caption. Multiple matches are skipped. A unique match becomes an admin suggestion. Only a staff save publishes it. The player contacts one provider only when selected. Embedding still depends on the publisher's privacy and regional settings.

For optional Shopify draft inventory checks follow inventory-mirror.md. The scheduler requires SHOPIFY_MAPPING_PATH and SHOPIFY_ADMIN_TOKEN. The default is preview. Explicit apply mode accepts draft products only. Published products, order imports and bidirectional Shopify fulfillment are outside that job.

## Orders

Use Medusa Admin Orders for order lookup, payments, fulfillment, shipment tracking, returns and cancellation. Reconcile the payment provider before retrying an ambiguous charge. The public site stays in reservation mode until production stock, shipping and payment configuration are verified. No social feed can modify an order or enable checkout.

## Customer review submission

Run the same idempotent setup command after deploying the review routes. A signed-in customer with a completed, non-draft order can request the original artwork SKUs on that order and submit one rated review per artwork, with explicit permission to publish the specified display name and review. Pending and rejected submissions are not public. The moderation queue under Artwork media allows staff to approve or reject; approval updates the public content revision atomically and invalidates concurrent editor writes. The public listing does not expose customer or order identifiers. Staff can withdraw published text through the artwork editor. This workflow does not claim that completion proves delivery or payment, and it does not display a verified-purchase badge. Configure retention and customer deletion procedures before launching the review service. Existing curated testimonials remain separate in the editor workflow.

## Shopify order monitoring

After the existing schema setup script, the separate **Shopify orders** admin page displays the tracked Shopify order snapshots and potential overlaps with Medusa orders. The page is an audit, not an order fulfillment system. See [shopify-order-reconciliation.md](shopify-order-reconciliation.md) for deployment and recovery.

## Localized custom administration

The **Artwork media** and **Shopify orders** pages share the 40 catalog locales. The language selector defaults to the browser language (English for unsupported locales) and remembers the selection in browser storage. Arabic, Hebrew, Persian and Urdu apply right-to-left direction locally to these pages. Video URLs remain left-to-right and original review quotations retain their own language. Translated interface messages do not modify product data or customer quotations. The native Medusa navigation and other built-in admin pages remain governed by Medusa's own locale support. Custom dictionary copy requires specialist linguistic review before international rollout.
