# FIT ID — Prijava i nalozi

## Kako radi

1. Forma poziva server akciju u `src/lib/auth/actions.ts`, a `validation.ts` proverava unos.
2. Supabase Auth čuva nalog i lozinku. FIT ID nikada ne upisuje lozinku u svoje tabele ni logove.
3. Sesija je u `httpOnly` kolačiću, koji JavaScript u browseru ne može da pročita.
4. `src/proxy.ts` osvežava sesiju i rano preusmerava neprijavljene posetioce.
5. `requireUser()` u `src/lib/auth/user.ts` donosi konačnu odluku. **Poziva se u svakoj privatnoj stranici, akciji i upitu.**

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
- [ ] Ograničenje broja pokušaja po posetiocu. Zahtevi ka Supabase-u idu sa našeg servera, pa ograničenje po IP adresi vidi server, a ne posetioca.
- [ ] Konačni Uslovi korišćenja i Politika privatnosti, uz novu `LEGAL_VERSION`.
- [ ] Promena emaila, izvoz podataka i brisanje naloga.
- [ ] Povlačenje marketing saglasnosti u podešavanjima.
