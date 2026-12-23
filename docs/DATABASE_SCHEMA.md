# FIT ID — Database Schema Draft

This is a conceptual design, not a final executable migration. Before writing SQL, Claude must confirm Supabase conventions, relationships, uniqueness rules, indexes, delete behaviour and RLS policies.

## 1. Ownership and identity

- Use Supabase `auth.users` for identity and credentials.
- Do not duplicate passwords in application tables.
- Application tables should reference `auth.users(id)` through a `user_id` foreign key where the record belongs to one user.
- Derive the current user from the verified session / `auth.uid()`; never trust a client-supplied user ID.

## 2. Proposed entities

| Table | Purpose | Important fields |
|---|---|---|
| `profiles` | Public-ish app profile linked to auth identity | `id/user_id`, `display_name`, `units`, `created_at`, `updated_at` |
| `body_profiles` | Main Fit ID body profile | `id`, `user_id`, `height`, `weight`, `preferred_fit`, `updated_at` |
| `body_measurements` | Individual body measurements | `id`, `user_id`, `measurement_type`, `value`, `unit`, `source`, `confidence`, `measured_at` |
| `user_consents` | Consent history | `id`, `user_id`, `consent_type`, `version`, `granted_at`, `withdrawn_at` |
| `brands` | Brand registry | `id`, `name`, `website`, `status`, `market` |
| `merchants` | Partner merchant account | `id`, `owner_user_id`, `name`, `status`, integration metadata |
| `products` | Normalized product catalog | `id`, `brand_id`, `merchant_id`, `external_product_id`, `name`, `category`, `description`, `product_url`, `market`, `source_updated_at` |
| `product_images` | Product image metadata | `id`, `product_id`, `image_url/storage_path`, `image_type`, `source`, rights metadata |
| `product_variants` | Size/color/SKU/availability | `id`, `product_id`, `external_variant_id`, `sku`, `size_label`, `color`, `price`, `currency`, `availability` |
| `product_measurements` | Garment measurements per variant | `id`, `variant_id`, `measurement_type`, `value`, `unit`, `measurement_source` |
| `fit_recommendations` | Recommendation history | `id`, `user_id`, `product_id`, `variant_id`, `recommended_size`, `confidence`, `explanation`, `created_at` |
| `try_on_sessions` | Virtual try-on jobs and results | `id`, `user_id`, `product_id`, `status`, `input_storage_path`, `output_storage_path`, timestamps |
| `wardrobe_items` | User-owned/saved garments | `id`, `user_id`, `product_id`, `variant_id`, `size_label`, `status`, `fit_feedback`, `purchased_at` |
| `wishlist_items` | Saved products | `id`, `user_id`, `product_id`, `created_at` |
| `outfits` | User-defined outfits | `id`, `user_id`, `name`, `created_at` |
| `outfit_items` | Products in an outfit | `id`, `outfit_id`, `wardrobe_item_id` |
| `sync_jobs` | Catalog sync job status | `id`, `brand_id`, `merchant_id`, `status`, `started_at`, `finished_at`, `error_summary` |
| `audit_logs` | Security/admin events | `id`, `actor_id`, `action`, `resource_type`, `resource_id`, `created_at` |

## 3. Important constraints to decide during implementation

- One profile per auth user unless a clear future multi-profile use case is approved.
- Use database `CHECK` constraints for positive measurement values and valid enumerated statuses where appropriate.
- Store all measurements with explicit units; do not mix cm and inches without conversion.
- Prefer canonical measurement type codes, e.g. `chest`, `waist`, `hips`, `inseam`, `shoulder_width`, `arm_length`.
- Make source product identifiers unique within a source/merchant/market scope.
- Use soft deactivation for products removed from an active feed; preserve references needed for wardrobe and order history.
- Add `created_at` and `updated_at` consistently.
- Add indexes for user-owned rows, product search/filter fields, external IDs and sync status.
- Store image object keys rather than public permanent URLs for private user photos.

## 4. RLS policy principles

For user-private tables (`profiles`, `body_profiles`, `body_measurements`, `user_consents`, `fit_recommendations`, `try_on_sessions`, `wardrobe_items`, `wishlist_items`, `outfits`):

- authenticated users can select only rows whose `user_id = auth.uid()`;
- users can insert only rows whose `user_id = auth.uid()`;
- users can update/delete only their own rows;
- use explicit role requirements and validate server-side inputs as well.

For merchant-owned data:

- merchants can manage only products belonging to their merchant account;
- users cannot write arbitrary products into a partner's catalog;
- admin operations must be narrowly scoped and audited.

For shared catalog reads:

- public product data may be readable only when a product is active and approved for display;
- internal connector metadata, credentials and sync errors must not be public.

## 5. Storage policy principles

- Use separate private buckets or clear path conventions for user photos and generated try-on images.
- Object paths must include the owning user ID.
- Signed URLs should be short-lived.
- Validate image MIME type, extension, file size and processing limits server-side.
- A user must not be able to read, overwrite or delete another user's files.
- Define retention/deletion behaviour before enabling body-photo upload.

## 6. Migration plan

1. Start with profile and Fit ID measurement tables only when the app reaches the profile phase.
2. Add catalog tables when the product catalog phase begins.
3. Add recommendation history when Smart Size is implemented.
4. Add storage metadata and try-on tables only when Virtual Try-On is scheduled.
5. Add merchant and sync tables only for a real partner/feed integration.

Every schema change must be a versioned migration in the repository. Test migrations against a development project before applying them to production.
