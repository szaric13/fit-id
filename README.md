# FIT ID

**Your body. Your fit. Your wardrobe.**

Web aplikacija u razvoju. Gotove su Faza 0 (osnova, dizajn sistem, landing), Faza 1 (nalozi i prijava), Faza 2 (profil i mere), Faza 3 (katalog i CSV uvoz), Faza 4 (Smart Size) i Faza 5 (garderoba, wishlist i istorija veličina). U Fazi 6 je „Live mirror“ (odeća uživo pred kamerom) uključen svuda, a AI slike rade besplatno na sopstvenom računaru i na internetu su isključene.

## Pokretanje

Potrebni su Node.js 22 ili noviji i Docker (za lokalni Supabase).

```bash
npm install
```

```bash
npx supabase start
```

Kopiraj `.env.example` u `.env.local` i upiši `API_URL` i `PUBLISHABLE_KEY` koje ispiše prethodna komanda. Zatim:

```bash
npm run dev
```

Aplikacija je na http://localhost:3000, a emailovi koje lokalno šalje na http://localhost:54324. Bez `.env.local` landing radi, a stranice za prijavu javljaju da nalozi nisu dostupni.

| Komanda | Šta radi |
|---|---|
| `npm run dev` | Razvojni server |
| `npm run check` | Lint, provera tipova i produkcijski build |
| `npm test` | Playwright testovi nad build-om (prvo pokreni `npm run build` i `npx supabase start`) |

Pre prvog testiranja instaliraj browser:

```bash
npx playwright install chromium
```

## Struktura koda

- `src/app/(marketing)` — javne stranice
- `src/app/app` — okvir aplikacije sa praznim stanjima
- `src/app/design-system` — pregled boja, tipografije i komponenti
- `src/components/ui` — shadcn/ui komponente prilagođene FIT ID-u
- `src/config/navigation.ts` — navigacija na jednom mestu
- `src/content/images.ts` — sve fotografije na jednom mestu
- `src/lib/auth` — pravila, validacija i akcije za naloge
- `supabase/migrations` — sve promene baze

Prijava i Supabase: `docs/AUTHENTICATION.md`. Profil i mere: `docs/FIT_PROFILE.md`. Katalog i uvoz: `docs/CATALOG.md`. Preporuka veličine: `docs/SMART_SIZE.md`. Garderoba i wishlist: `docs/WARDROBE.md`. AI isprobavanje: `docs/VIRTUAL_TRY_ON.md`. Odeća uživo pred kamerom: `docs/LIVE_MIRROR.md`. Objavljivanje: `docs/DEPLOYMENT.md`. Dizajn odluke: `docs/DESIGN_SYSTEM.md`. Izvori fotografija: `docs/IMAGE_CREDITS.md`.

---

# Početni paket dokumentacije

Dobrodošao u razvoj FIT ID-a. Ovaj folder sadrži specifikaciju proizvoda, vizuelnu referencu i pravila rada za Claude Code.

## Šta se nalazi u paketu

- `CLAUDE.md` — trajna projektna pravila koja Claude Code treba da pročita pre rada.
- `docs/FIT_ID_SPECIFICATION.md` — kompletna tekstualna specifikacija proizvoda, prebačena iz PDF-a u Markdown.
- `docs/ARCHITECTURE.md` — dogovorena početna tehnička arhitektura.
- `docs/DATABASE_SCHEMA.md` — nacrt relacionog modela i pravila pristupa.
- `docs/ROADMAP.md` — faze razvoja i redosled implementacije.
- `docs/BRAND_INTEGRATIONS.md` — način povezivanja brendova i kataloga proizvoda.
- `docs/SECURITY.md` — bezbednosni i privacy zahtevi.
- `docs/assets/fit-id-visual-reference.png` — konceptualna vizuelna tabla.
- `docs/reference/FIT_ID_Konacna_specifikacija_i_vizuelni_dizajn.pdf` — originalni PDF.
- `prompts/FIRST_TASK.md` — prvi zadatak za Claude Code.

## Kako da počneš

1. Raspakuj ceo folder na računaru.
2. Otvori folder `FIT_ID_Claude_Starter_Pack` u Visual Studio Code-u.
3. Otvori terminal u tom folderu.
4. Pokreni `claude` (ako je Claude Code instaliran i prijavljen).
5. U Claude Code-u pošalji:

   `Read CLAUDE.md, then read docs/FIT_ID_SPECIFICATION.md, docs/ARCHITECTURE.md, docs/ROADMAP.md and prompts/FIRST_TASK.md. Start with the first task only. Before changing files, inspect the environment and explain the implementation plan in Serbian. Do not implement the entire application at once.`

6. Prođi plan koji Claude predloži. Odobri samo prvi ograničeni zadatak.

## Važno

Ovaj paket je **specifikacija i početni razvojni brief**, nije već napravljena aplikacija. Prvi zadatak je da Claude inicijalizuje stabilnu web osnovu i početni UI, a ne da napravi sve module odjednom.

Vizuelna tabla je konceptualna referenca. Njeni sitni tekstovi i pojedini detalji na generisanoj slici mogu biti neprecizni. Claude treba da koristi njen opšti vizuelni pravac, a da funkcionalnosti implementira prema tekstualnoj specifikaciji.

## Predložena struktura kada razvoj počne

```text
fit-id/
├── CLAUDE.md
├── README.md
├── docs/
│   ├── FIT_ID_SPECIFICATION.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── ROADMAP.md
│   ├── BRAND_INTEGRATIONS.md
│   ├── SECURITY.md
│   ├── assets/
│   └── reference/
├── prompts/
│   └── FIRST_TASK.md
├── src/                 # aplikacioni kod koji Claude kreira
├── public/              # javni, neosetljivi asset-i
├── supabase/            # SQL migracije i Supabase podešavanja
└── .env.example         # samo nazivi promenljivih, bez tajni
```

Ne mora se slepo pratiti ova struktura ako Claude predloži bolji standardni Next.js raspored. Svaku veću promenu strukture treba prvo objasniti.
