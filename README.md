# FIT ID

**Your body. Your fit. Your wardrobe.**

A web app that recommends clothing sizes from your body measurements and shows clothes on you through the camera.

[Live demo](https://fit-id-78zv.onrender.com) (free hosting, so the first load can take a minute or two)

> In development. The catalog contains demo products only, and the sizing rules are a first estimate that has not been
> checked against real purchases.

| | |
|---|---|
| Web | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS |
| Data and accounts | PostgreSQL and Auth on Supabase, row-level security |
| Camera | MediaPipe, WebGL 2 |
| Tests | Playwright (unit and browser), axe |

## What it does

- **Fit profile:** body measurements, preferred fit and units.
- **Smart Size:** recommends a size for a garment, with an explanation and a confidence level.
- **Catalog:** products, variants and garment measurements, imported from CSV.
- **Wardrobe and wishlist:** saved items and size history. Feedback on a worn item changes later suggestions for it.
- **Live mirror:** clothes follow your body in front of the camera.
- **AI try-on images:** run on your own computer. Switched off on the public site.

## How it works

```mermaid
flowchart LR
    Browser["Browser<br/>React, live mirror"] -->|server actions| App["Next.js server"]
    App -->|user session| Auth["Supabase Auth"]
    App --> DB[("PostgreSQL<br/>row-level security")]
    CSV["CSV import"] --> DB
    App -.->|optional| AI["Local try-on service<br/>Python"]
```

**Private data.** All 17 tables have row-level security, so the database itself checks who may read or change a row, in
addition to the checks on the server. Schema changes are SQL migrations in
[`supabase/migrations`](supabase/migrations).

**Size recommendation.** For every size, the engine compares garment and body measurements with the room that the chosen
fit needs. Sizes that are too tight are ruled out, and the closest of the rest wins. If the data is not good enough, the
confidence drops or no size is suggested. The logic is separate from the UI and the database, in
[`src/lib/sizing`](src/lib/sizing).

**Live mirror.** MediaPipe finds the joints and the outline of the body, and WebGL 2 draws the garment over them. The
camera image never leaves the device.

## Run it

You need Node.js 22 or newer and Docker, for a local Supabase.

```bash
npm install
npx supabase start
```

Copy `.env.example` to `.env.local` and fill in the `API_URL` and `PUBLISHABLE_KEY` that the last command printed. Then:

```bash
npm run dev
```

The app is at http://localhost:3000 and the emails it sends locally are at http://localhost:54324.

## Tests

```bash
npx playwright install chromium   # once
npm run check                     # lint, types and production build
npm test                          # needs the build and the local Supabase
```

The tests cover sizing rules, CSV import, accounts, the catalog, the wardrobe and the live mirror, on desktop, tablet
and phone sizes.

## Documentation

The guides are in Serbian unless marked otherwise.

| | |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) (English) · [Security](docs/SECURITY.md) (English) | Design and privacy rules |
| [Smart Size](docs/SMART_SIZE.md) | Sizing rules, with worked examples |
| [Catalog](docs/CATALOG.md) · [Fit profile](docs/FIT_PROFILE.md) · [Wardrobe](docs/WARDROBE.md) | Features |
| [Live mirror](docs/LIVE_MIRROR.md) · [AI try-on](docs/VIRTUAL_TRY_ON.md) | Clothes on the body |
| [Backlog](docs/BACKLOG.md) · [Roadmap](docs/ROADMAP.md) (English) | What comes next |
| [Accounts](docs/AUTHENTICATION.md) · [Deployment](docs/DEPLOYMENT.md) | Setup and hosting |

## Known limits

- Shoes are not supported, because the profile has no foot measurements.
- The live mirror shows a garment of the right type, color and size, not a photo of the exact product.
- GitHub runs lint, type checks, the build and the unit tests on every push. The browser tests run locally only.

## Author

**Strahinja Zarić**
