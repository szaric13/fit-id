# FIT ID — Objavljivanje na Render

## Odluka: šta ide gde

| Deo | Gde | Zašto |
|---|---|---|
| Next.js aplikacija | Render Web Service, Frankfurt | Stranice i server akcije rade kao jedan Node.js servis |
| Baza, nalozi, kasnije slike | Supabase, EU region | Prijava i RLS se oslanjaju na Supabase Auth; Render nema zamenu za to |
| AI servis za Virtual Try-On (Faza 6) | Poseban Render servis | Tek kada nam zaista zatreba |

**Razmatrano:** Render Postgres umesto Supabase-a. Odbačeno jer bi tražilo nov sistem za naloge, sesije, emailove i privatne slike. Supabase može i sam da se hostuje, ali bismo tada mi održavali njegove servise i rezervne kopije.

**Povratak:** aplikacija je običan Node.js servis i nije vezana za Render. `render.yaml` je jedini fajl specifičan za njega.

## Trenutno stanje

Aplikacija je na https://fit-id-78zv.onrender.com, na besplatnom planu. Servis `fit-id` je napravljen preko Render API-ja sa istim podešavanjima kao u `render.yaml`. Dok Supabase nije povezan, rade samo javne stranice.

## Povezivanje sa Supabase-om

1. Napravi Supabase projekat u EU i primeni migracije (`docs/AUTHENTICATION.md`).
2. U Render-u, servis `fit-id` > Environment, upiši `NEXT_PUBLIC_SUPABASE_URL` i `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable ključ). Ugrađuju se tokom build-a, pa posle promene treba novi build.
3. U Supabase-u postavi Site URL na `https://fit-id-78zv.onrender.com`, inače linkovi u emailovima vode na pogrešnu adresu.
4. Proveri registraciju, email, login i logout na javnoj adresi.

**Emailovi:** bez sopstvenog SMTP servisa Supabase šalje poštu [samo članovima tvog Supabase tima, najviše 2 poruke na sat](https://supabase.com/docs/guides/auth/auth-smtp). Ti možeš da isprobaš registraciju, a drugi ljudi tek kada povežemo SMTP.

## Nova verzija

Slanje koda na `main` **ne menja sajt**. U Render-u izaberi **Manual Deploy > Deploy latest commit**. Ako build ne uspe, stara verzija nastavlja da radi.

## Kako je podešeno

- `plan: free` je za probu. Besplatan servis se gasi kada nema poseta, pa je prvo otvaranje sporo. Za javnost pređi na plaćeni plan.
- `autoDeployTrigger: "off"`: objavljivanje pokrećeš ručno, da nedovršen commit na `main` ne bi odmah bio javan.
- `/api/health` govori Render-u da je nova verzija spremna.
- Bez Supabase promenljivih javne stranice rade, a prijava javlja da nije dostupna.

## Redosled kod promena baze

Prvo primeni migraciju, pa objavi aplikaciju. Migracija zato mora da radi i sa prethodnom verzijom koda. Pre rizične migracije napravi rezervnu kopiju.

## Virtual Try-On

Isključen je dok `TRY_ON_PROVIDER` nije postavljen u Render-u, i tada aplikacija ne traži fotografije. Pre uključivanja:

1. Reši otvorena pitanja iz `docs/VIRTUAL_TRY_ON.md`.
2. Zakaži `npm run try-on:cleanup` jednom dnevno, na primer kao Render Cron Job. **Bez toga ne važe rokovi brisanja koje obećavamo korisnicima.**
3. Upiši `FASHN_API_KEY` i `TRY_ON_PROVIDER=fashn` u Render. Komandi za čišćenje treba tajni Supabase ključ, a web aplikaciji ne.

## Pre javnog puštanja

Važi i spisak iz `docs/AUTHENTICATION.md`: email servis, ograničenje pokušaja prijave i pravni tekstovi.
