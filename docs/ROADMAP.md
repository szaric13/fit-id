# FIT ID — Development Roadmap

## Guiding principle

Build a secure, useful web MVP first. Add AI, external retailers and mobile only after the foundation is stable. Do not create all features in one coding session.

## Phase 0 — Project foundation

**Goal:** create a clean, runnable Next.js application.

- Initialize Git repository and Next.js App Router + TypeScript + Tailwind.
- Establish design tokens, typography, spacing and reusable UI primitives.
- Build a responsive landing page and initial navigation.
- Add README setup instructions and `.env.example` only when variables are needed.
- Add lint/type-check scripts and a basic smoke test.

**Done when:** app runs locally, design is responsive, build/lint/type checks pass, and the first Git commit is created.

## Phase 1 — Authentication

- Supabase project setup.
- Sign up and email confirmation.
- Login and logout.
- Forgot/reset password.
- Protected routes and correct session refresh handling.
- Account settings and safe errors.

**Done when:** a user can register, verify, sign in, sign out, reset password, and private routes are inaccessible after logout.

## Phase 2 — My Fit ID

- Profile onboarding.
- Height, weight, units and fit preferences.
- Manual body measurements and measurement guidance.
- Save/update/delete and load profile after a new session.
- RLS policies and ownership tests.

**Done when:** user data persists across logout/login and user A cannot access user B's data.

## Phase 3 — Explore Brands and catalog foundation

- Brand directory with honest connection status.
- Product catalog UI, categories, filters and product detail page.
- Seed data marked as demo data.
- CSV product import with validation and error reporting.
- Source, market, price currency and last-synced metadata.

**Done when:** user can explore demo products and understand their source/status; CSV import is repeatable and validated.

## Phase 4 — Smart Size

- Canonical measurement units and mappings by clothing category.
- First transparent rule-based recommendation algorithm.
- Explanations, missing-data handling and confidence/quality indicator.
- Unit tests with known fixtures and manually reviewed examples.
- User feedback after purchase.

**Done when:** recommendation is deterministic, explained, tested, and does not invent garment measurements.

## Phase 5 — Wardrobe and wishlist

- Save product to wishlist.
- Add owned item to wardrobe.
- Store size, date, status and fit feedback.
- Edit/delete and persist after login/logout.

**Done when:** users can manage their own saved and purchased items with RLS.

## Phase 6 — Virtual Try-On

- Select an authorized product image and user photo.
- Consent and upload flow.
- AI provider adapter / server-side job handling.
- Processing status, retries, limits and failure handling.
- Store result privately and allow deletion.

**Done when:** a controlled pilot works and results are labelled as visual simulations.

## Phase 7 — First real partner integration

- Choose one willing/authorized merchant.
- Confirm API/feed permissions and available fields.
- Implement one connector to normalized FIT ID product model.
- Synchronize products, variants, images, prices, availability and timestamps as permitted.
- Add monitoring and merchant-facing error reports.

**Done when:** one approved integration is operating reliably. Do not claim Zara or any other brand is connected before this is true.

## Phase 8 — Mobile and scale

- Build Expo/React Native app on the same backend.
- Add more brand connectors and supported markets.
- Improve Smart Size using user feedback and validated data.
- Add outfits and other advanced personalization.

## Suggested task cadence

For each task:
1. Plan and define acceptance criteria.
2. Implement the smallest slice.
3. Run lint, type-check and tests.
4. Manually inspect the user flow.
5. Review security and data access.
6. Commit the stable change.
7. Update docs and roadmap.

Do not interpret sprint numbers as fixed calendar weeks. Actual duration depends on the developer's available time and the learning curve.
