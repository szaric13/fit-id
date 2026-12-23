# FIT ID — Initial Technical Architecture

## 1. Architecture decisions for MVP

The initial product should be a modular monolith, not a microservice architecture.

- **Web application:** Next.js App Router + TypeScript.
- **UI:** React + Tailwind CSS; reusable components and design tokens.
- **Identity:** Supabase Auth.
- **Primary database:** Supabase PostgreSQL.
- **Authorization:** PostgreSQL Row Level Security plus server-side authorization checks.
- **Storage:** Supabase Storage, private buckets for user uploads and try-on results.
- **Hosting:** choose after the first working local version; Vercel is a reasonable candidate for the Next.js app.
- **Future AI service:** add a separate Python/FastAPI service only when Virtual Try-On or computer-vision workloads are introduced.
- **Future mobile:** Expo/React Native consuming the same backend and auth/database layer.

## 2. Logical components

```text
Browser (Next.js)
  ├── Public pages (landing, FAQ, terms, privacy)
  ├── Authentication pages (sign up, login, reset)
  ├── Protected app (dashboard, Fit ID, catalog, wardrobe)
  └── Server actions / route handlers
          │
          ├── Supabase Auth
          ├── PostgreSQL + RLS
          ├── Private object storage
          └── Domain modules
                ├── Fit Profile
                ├── Product Catalog
                ├── Smart Size
                ├── Wardrobe / Wishlist
                ├── Brand Connectors (later)
                └── Virtual Try-On adapter (later)
```

## 3. Suggested code boundaries

Use the standard Next.js structure chosen by the current project generator. Within it, keep business logic separated from UI components. Suggested conceptual boundaries:

- `auth`: session helpers, callbacks, route protection.
- `profiles`: profile data and validation.
- `measurements`: measurement types, units and validation.
- `catalog`: normalized product and variant types, queries and filters.
- `sizing`: size recommendation logic and tests.
- `wardrobe`: saved items and feedback.
- `integrations`: brand connector interfaces and CSV import, later.
- `storage`: private upload helpers and signed URL handling, later.

Do not force a specific folder layout if the standard generator or a clear Next.js convention suggests another. Explain significant deviations.

## 4. Data flow principles

- The browser renders UI and submits validated user actions.
- The server verifies the current session and permissions.
- Supabase Auth is the identity provider.
- PostgreSQL stores durable business data.
- RLS is a second enforcement layer, not a replacement for careful server code.
- Private images are uploaded only after validating type, size, ownership and consent.
- External retailer data must pass through a connector/normalization layer before being stored in FIT ID's catalog.

## 5. Smart Size as a domain module

Keep recommendation logic independent from React components and database query code. A recommendation input should include:

- user measurements with units and source;
- product/variant measurements and units;
- category-specific measurement mapping;
- garment cut and stretch information when known;
- the user's preferred fit;
- data completeness/quality metadata.

A result should include a recommended size only when required measurements are available, plus explanation, confidence/quality indicator, missing-data warnings, and alternatives when justified. Never generate measurements that are not provided or validated.

## 6. Virtual Try-On as an adapter

Do not couple the main web app to one specific model implementation. Define a provider/adapter boundary later:

- validate the input photo and explicit consent;
- fetch an authorized product image;
- submit a server-side job to the provider;
- persist a job status and output storage key;
- show processing, success and failure states;
- support user-initiated deletion.

The first MVP does not need to execute an AI model.

## 7. Environment variables

Create `.env.example` with variable names only. Do not commit actual secrets.

Expected variables when Supabase is introduced may include:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

The service-role key is server-only and must never be exposed to the browser. Prefer the narrowest permissions possible. Never paste real credentials into chat or commit them to Git.

## 8. Testing strategy

- Unit tests for validation and Smart Size rules.
- Integration tests for database access and ownership rules.
- Auth flow tests for sign up, login, logout and reset.
- UI smoke tests for high-value user journeys.
- Manual checks at mobile and desktop breakpoints.
- Verify RLS by testing at least two separate users.

## 9. Architecture decision process

For every material change, Claude should write a brief decision note:

- context/problem;
- options considered;
- chosen option and why;
- trade-offs;
- migration or rollback impact.

Do not introduce microservices, queues, Redis, event buses, or complex infrastructure before a demonstrated need.
