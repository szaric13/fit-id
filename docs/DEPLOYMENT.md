# FIT ID — Objavljivanje na Render

## Odluka: šta ide gde

| Deo | Gde | Zašto |
|---|---|---|
| Next.js aplikacija | Render Web Service, Frankfurt | Stranice i server akcije rade kao jedan Node.js servis |
| Baza, nalozi, kasnije slike | Supabase, EU region | Prijava i RLS se oslanjaju na Supabase Auth; Render nema zamenu za to |
| AI servis za Virtual Try-On (Faza 6) | Poseban Render servis | Tek kada nam zaista zatreba |

**Razmatrano:** Render Postgres umesto Supabase-a. Odbačeno jer bi tražilo nov sistem za naloge, sesije, emailove i privatne slike. Supabase može i sam da se hostuje, ali bismo tada mi održavali njegove servise i rezervne kopije.

**Povratak:** aplikacija je običan Node.js servis i nije vezana za Render. `render.yaml` je jedini fajl specifičan za njega.

## Trenutno stanje (23. decembar 2026)

| Deo | Gde | Plan |
|---|---|---|
| Aplikacija | https://fit-id-78zv.onrender.com, Render, Frankfurt | besplatan |
| Baza, nalozi, privatne slike | Supabase projekat `fit-id`, Frankfurt | besplatan |

- Servis je napravljen preko Render API-ja sa istim podešavanjima kao u `render.yaml`.
- Sve migracije su primenjene pod istim oznakama kao u `supabase/migrations`, pa `npx supabase db push` nastavlja od sledeće nove.
- U katalogu su samo demo proizvodi, bez majice za Try-On.
- Prijava, mere, katalog, Smart Size, wishlist, garderoba, odjava i razdvojenost dva korisnika provereni su na javnoj adresi.

## Emailovi: šta još treba uraditi u Supabase-u

Konektor nema pristup ovim podešavanjima, pa ih unosi vlasnik projekta.

1. **Authentication > URL Configuration > Site URL:** `https://fit-id-78zv.onrender.com`. Bez toga link iz emaila vodi na `localhost`.
2. **Authentication > SMTP:** bez sopstvenog SMTP servisa Supabase šalje poštu [samo članovima Supabase tima, najviše 2 poruke na sat](https://supabase.com/docs/guides/auth/auth-smtp). Besplatno rešenje za probu je Gmail:
   - na Google nalogu uključi potvrdu u dva koraka i napravi App Password;
   - Host `smtp.gmail.com`, Port `465`, Username je tvoja Gmail adresa, a Password je App Password, ne lozinka naloga;
   - primaoci vide tvoju Gmail adresu kao pošiljaoca.
3. **Authentication > Email Templates:** nalepi `supabase/templates/confirmation.html` (Confirm signup), `supabase/templates/recovery.html` (Reset password) i `supabase/templates/email_change.html` (Change email address). Na besplatnom planu ovo je [dostupno tek uz sopstveni SMTP](https://supabase.com/docs/guides/auth/auth-email-templates). Registracija i promena zaboravljene lozinke rade i sa standardnim Supabase šablonima, ali link za novu lozinku tada mora da se otvori u istom pregledaču u kom je zatražen. Naši šabloni nemaju to ograničenje. **Unutar `{{ }}` stoji oznaka koju Supabase sam popunjava, nikada adresa.**
4. **Authentication > Sign In / Providers > Email:** najmanja dužina lozinke 10.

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
