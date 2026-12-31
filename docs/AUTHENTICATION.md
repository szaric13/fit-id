# FIT ID — Prijava i nalozi

## Kako radi

1. Forma poziva server akciju u `src/lib/auth/actions.ts`, a `validation.ts` proverava unos.
2. Supabase Auth čuva nalog i lozinku. FIT ID nikada ne upisuje lozinku u svoje tabele ni logove.
3. Sesija je u `httpOnly` kolačiću, koji JavaScript u browseru ne može da pročita.
4. `src/proxy.ts` osvežava sesiju i rano preusmerava neprijavljene posetioce.
5. `requireUser()` u `src/lib/auth/user.ts` donosi konačnu odluku. **Poziva se u svakoj privatnoj stranici, akciji i upitu.** Ako server za prijavu ne odgovori, korisnik se ne smatra odjavljenim: stranica prikazuje grešku i dugme za ponovni pokušaj, bez ikakvih podataka.

## Odluke

| Odluka | Razlog | Cena |
|---|---|---|
| Link iz emaila otvara stranicu sa dugmetom | Email skeneri automatski otvaraju linkove i potrošili bi token | Jedan klik više |
| Sesija se proverava na Supabase serveru | Odjava sa svih uređaja važi odmah, a ne tek kada token istekne | Dodatni zahtev po stranici |
| Odjava je POST sa punim učitavanjem | Next.js inače čuva prethodnu privatnu stranicu skrivenu u browseru | Nema animiranog prelaza |
| Isti odgovor za postojeći i nepostojeći email | Niko ne može da proverava ko ima nalog | Poruka je manje određena |
| Saglasnosti upisuje trigger u bazi | Korisnik ne može da izmeni istoriju iz browsera | Verzija se menja u `src/config/legal.ts` |

## Povezivanje Supabase projekta

1. Napravi projekat na https://supabase.com, u EU regionu.
2. U `.env.local` upiši Project URL i **publishable** ključ. Secret ključ ovde nije potreban.
3. Poveži projekat i primeni migracije:

   ```bash
   npx supabase link
   ```

   ```bash
   npx supabase db push
   ```

4. U podešavanjima prijave (Authentication):
   - Site URL: adresa aplikacije;
   - potvrda emaila: uključena;
   - najmanja dužina lozinke: 10;
   - trenutna lozinka obavezna pri promeni: uključeno;
   - šabloni emaila: sadržaj iz `supabase/templates`.

`supabase/config.jsonc` važi za lokalni razvoj. Limiti u njemu su namerno visoki zbog testova. **Ne prenosi ih u produkciju.**

## Pre javnog puštanja

- [ ] Dozvoliti pretraživačima da indeksiraju sajt (`robots` u `src/app/layout.tsx`).
- [ ] Sopstveni SMTP servis za slanje emailova.
- [x] Ograničenje broja pokušaja po posetiocu i po nalogu (`src/lib/auth/attempt-limits.ts`).
- [ ] Pravnik: pregled nacrta Uslova i Politike privatnosti, ime odgovorne osobe i kontakt, uz novu `LEGAL_VERSION`.
- [x] Promena emaila, izvoz podataka i brisanje naloga (Settings).
- [x] Povlačenje marketing saglasnosti u podešavanjima.

## Zaštita od pogađanja lozinki

| Radnja | Jedan posetilac | Jedan nalog |
|---|---|---|
| Prijava | 20 neuspešnih za 15 minuta | 60 za 15 minuta |
| Registracija | 10 na sat | 5 na sat |
| Reset lozinke i ponovno slanje potvrde | 10 na sat | 5 na sat |
| Provera lozinke u Settings | 20 neuspešnih za 15 minuta | 10 za 15 minuta |

- Uspešna prijava se ne računa. Granica po nalogu je viša, da jedan posetilac ne bi mogao da zaključa tuđ nalog.
- Posetilac se prepoznaje po zaglavlju `CF-Connecting-IP`, koje upisuje Cloudflare ispred Render-a. `X-Forwarded-For` može da se lažira.
- Brojači su u memoriji servera. To je dovoljno dok aplikacija radi kao jedan servis, a gube se kada se servis ugasi ili ponovo objavi. Za više servera treba zajedničko skladište.

## Upravljanje nalogom

- **Promena emaila** traži lozinku i potvrdu sa obe adrese. Zauzeta adresa dobija isti odgovor kao slobodna.
- **Izvoz** je JSON sa svim podacima korisnika i linkovima ka slikama koji važe sat vremena.
- **Brisanje naloga** traži lozinku. Baza dodatno proverava da je lozinka uneta u poslednjih 5 minuta i da u skladištu više nema fajlova korisnika.

## Dve vrste linkova iz emaila

| Šablon u Supabase-u | Šta link nosi | Ograničenje |
|---|---|---|
| Naš (`supabase/templates`) | `token_hash`, pravo na našu stranicu | Nema, radi u svakom pregledaču |
| Standardni Supabase | Prvo ide na Supabase, pa se vraća sa `code` | Nova lozinka samo u pregledaču u kom je zatražena |

- Povratnu adresu određuje `src/config/site.ts`: `SITE_URL` za sopstveni domen, inače `RENDER_EXTERNAL_URL`, koji Render sam upisuje. Nikada se ne uzima iz zahteva, jer posetilac može da ga izmisli.
- Supabase prihvata povratnu adresu ako je na istom domenu kao **Site URL**. Pri promeni domena promeni oba.
- Iskorišćen ili istekao link dobija jasnu poruku i dugme za nov.
