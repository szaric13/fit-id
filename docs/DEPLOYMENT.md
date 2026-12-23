# FIT ID — Objavljivanje na Render

## Odluka: šta ide gde

| Deo | Gde | Zašto |
|---|---|---|
| Next.js aplikacija | Render Web Service, Frankfurt | Stranice i server akcije rade kao jedan Node.js servis |
| Baza, nalozi, kasnije slike | Supabase, EU region | Prijava i RLS se oslanjaju na Supabase Auth; Render nema zamenu za to |
| AI servis za Virtual Try-On (Faza 6) | Poseban Render servis | Tek kada nam zaista zatreba |

**Razmatrano:** Render Postgres umesto Supabase-a. Odbačeno jer bi tražilo nov sistem za naloge, sesije, emailove i privatne slike. Supabase može i sam da se hostuje, ali bismo tada mi održavali njegove servise i rezervne kopije.

**Povratak:** aplikacija je običan Node.js servis i nije vezana za Render. `render.yaml` je jedini fajl specifičan za njega.

## Prvo objavljivanje

1. Napravi Supabase projekat u EU i primeni migracije (`docs/AUTHENTICATION.md`).
2. U Render-u izaberi **New > Blueprint** i repozitorijum `fit-id`. Render čita `render.yaml`.
3. Upiši `NEXT_PUBLIC_SUPABASE_URL` i `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable ključ). Ugrađuju se tokom build-a, pa posle promene treba novi build.
4. U Supabase-u postavi Site URL na adresu koju dodeli Render, inače linkovi u emailovima vode na pogrešnu adresu.
5. Proveri registraciju, email, login i logout na javnoj adresi.

## Kako je podešeno

- `plan: free` je za probu. Besplatan servis se gasi kada nema poseta, pa je prvo otvaranje sporo. Za javnost pređi na plaćeni plan.
- `autoDeployTrigger: "off"`: objavljivanje pokrećeš ručno, da nedovršen commit na `main` ne bi odmah bio javan.
- `/api/health` govori Render-u da je nova verzija spremna.
- Bez Supabase promenljivih javne stranice rade, a prijava javlja da nije dostupna.

## Redosled kod promena baze

Prvo primeni migraciju, pa objavi aplikaciju. Migracija zato mora da radi i sa prethodnom verzijom koda. Pre rizične migracije napravi rezervnu kopiju.

## Pre javnog puštanja

Važi i spisak iz `docs/AUTHENTICATION.md`: email servis, ograničenje pokušaja prijave i pravni tekstovi.
