# FIT ID — Brand Integrations and Product Sync

## 1. Objective

Allow a user to choose a brand/retailer inside FIT ID, browse an authorized catalog for a selected market, open a product, receive a size recommendation, and later use an approved product image in Virtual Try-On.

## 2. Integration priority

Preferred order:

1. Official retailer/commerce API with permission.
2. Approved product feed (CSV, XML, JSON or equivalent).
3. Merchant portal with manual product entry or CSV upload.
4. Custom connector only where access and reuse are authorized.

Do not rely on unauthorized scraping, hidden endpoints, bypassing access controls, or methods that violate the retailer's terms. A brand card may say `Coming soon`, but may not imply a working integration if no approved data source exists.

## 3. First implementation

Start with an internal demo catalog and CSV import. This allows development of the UI, normalized product model, filters and Smart Size without pretending to have real-time retailer access.

CSV import should validate:
- required product ID/name/category/market;
- product URL and source/merchant identifier;
- image URL or uploaded image metadata;
- size variants and SKU where provided;
- price/currency if present;
- availability status and last-updated timestamp;
- garment measurement fields only when supplied by the merchant.

Invalid rows should be reported with row number and useful error message. Import should be repeatable without creating duplicate products.

## 4. Normalized product record

A connector maps source records into the same FIT ID shape:

- `brand_id` / `merchant_id`;
- `external_product_id`;
- `external_variant_id` / SKU;
- name, description and category;
- source product URL;
- market/country;
- permitted product images and source metadata;
- size, color and variant information;
- price and currency when supplied;
- availability when supplied;
- garment measurements if explicitly provided;
- `source_updated_at` and `last_synced_at`.

Preserve the source identifiers. Do not replace missing stock or measurement values with guesses.

## 5. Sync behaviour

- Support initial import and incremental updates.
- Use idempotent upsert keys scoped by merchant/source/market.
- Track sync job start/end, status, counts and safe error summaries.
- Handle rate limits and temporary source failures with backoff.
- Mark missing/deactivated products inactive after a verified complete sync; do not erase wardrobe history.
- Display market and last-updated time to users.
- Avoid claiming real-time availability unless the source actually guarantees it.

## 6. Try-On image requirements

Only use product images that the source/merchant permits FIT ID to display and process. Preserve source attribution and licensing metadata where required. Virtual Try-On should use the selected product/variant image, not a random search result or an image generated from an unverified product name.

## 7. Zara and other specific brands

Treat Zara, Massimo Dutti, H&M, Reserved, COS and other brand names as desired catalog targets, not confirmed integrations. Before implementing a production connector, verify that the retailer or authorized partner grants access to the required catalog, images, sizes, prices and stock fields for the relevant country/market.
