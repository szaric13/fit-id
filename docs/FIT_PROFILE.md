# FIT ID — Profil i mere

- **Jedinice:** baza uvek čuva cm i kg. `src/lib/fit-profile/units.ts` pretvara vrednosti pri unosu i prikazu. Smart Size zato nikada ne meša jedinice.
- **Prazno polje** je `NULL` („ne znamo“), nikada nula.
- **Pouzdanost** (`high`, `medium`, `low`) dolazi iz odgovora korisnika kako je merio. Smart Size će je koristiti u Fazi 4.
- **Izvor** je `manual`. Vrednost `estimated` je rezervisana za kasniji Body Scan.
- **Granice** su u `definitions.ts` i hvataju greške u kucanju. Baza ima svoje, šire granice.
- **Jedna vrednost po meri:** nova zamenjuje staru, istorija mera se ne čuva.
- **Pristup:** RLS dozvoljava korisniku samo sopstvene redove, a testovi to proveravaju sa dva naloga.

## Razlike u odnosu na `DATABASE_SCHEMA.md`

- `height` i `weight` su `height_cm` i `weight_kg`, da jedinica bude vidljiva u imenu.
- `profiles` i `body_profiles` koriste `user_id` kao primarni ključ, pa korisnik ne može imati dva profila.
- Dodato je polje `preferred_comfort` iz specifikacije.

Posle svake promene baze osveži tipove:

```bash
npx supabase gen types typescript --schema public > src/lib/supabase/database.types.ts
```
