# FIT ID — Katalog i CSV uvoz

## Demo katalog

Brendovi **Demo Atelier** i **Demo Studio** su izmišljeni, kao i njihove cene i mere. Svaki proizvod nosi oznaku „Demo“.

1. Napravi fajl `.env.import` (Git ga ignoriše) sa `NEXT_PUBLIC_SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY`. Lokalne vrednosti daje `npx supabase status`.
2. Uvezi demo proizvode:

```bash
npm run catalog:demo
```

Testovi koriste isti fajl i rade samo sa lokalnom bazom.

**Tajni ključ zaobilazi RLS.** Ne upisuj ga u `.env.local` ni u Render, jer web aplikaciji nije potreban.

## Uvoz fajla

Provera bez upisa:

```bash
npm run catalog:import -- demo-atelier data/demo/demo-atelier-rs.csv --dry-run
```

- Bez `--dry-run` podaci se upisuju. Isti fajl može da se uveze više puta bez duplikata.
- `--complete` znači da je fajl ceo katalog brenda za to tržište. Proizvodi kojih nema u fajlu se sakrivaju, ali se ne brišu.
- Bilo koja greška zaustavlja ceo uvoz. Ispisuju se broj reda, razlog i šta treba ispraviti.
- Tabela `sync_jobs` čuva uspešne uvoze i one koje je baza odbila. Greške u samom fajlu se samo ispisuju.

## Format

Jedan red je jedna veličina u jednoj boji, i ista kombinacija ne sme da se ponovi. Jedan fajl je jedno tržište.

Iz Excel-a se fajl čuva kao **CSV UTF-8**. Običan CSV gubi slova č, ć, š, ž i đ, pa se odbija. Kolone mogu da budu razdvojene zarezom, tačka-zarezom ili tabulatorom, a brojevi se pišu sa decimalnom tačkom.

| Kolone | Pravilo |
|---|---|
| `external_id`, `market`, `name`, `category`, `department`, `sku`, `size` | Obavezno |
| `description`, `cut`, `material`, `stretch`, `product_url`, `color`, `source_updated_at` | Opciono |
| `price`, `currency` | Uvek zajedno; RSD za `RS`, EUR za `ES` |
| `availability` | `in_stock`, `out_of_stock`, `unknown`; prazno znači `unknown` |
| `image_url`, `image_alt`, `image_rights` | Uvek zajedno; `image_rights` kaže ko je dozvolio prikaz |
| `image_try_on` | `yes` samo ako je prodavnica dozvolila i AI obradu slike; prazno znači `no` |
| `chest_cm`, `waist_cm`, `hips_cm`, `shoulder_width_cm`, `sleeve_length_cm`, `neck_cm`, `inseam_cm`, `thigh_cm`, `length_cm` | Samo ako ih je prodavnica dostavila |

**Obimi su pun krug.** Ako prodavnica meri odeću položenu na ravno, širinu grudi, struka, kukova i butine treba prethodno pomnožiti sa dva. Uvoz odbija grudi i kukove ispod 60 cm, struk ispod 45 i butinu ispod 30, jer su to gotovo sigurno mere položenog komada. Veće položene mere ne može da prepozna, pa fajl treba pregledati.

Dozvoljene vrednosti su u `src/lib/catalog/definitions.ts`.

## Novi brend

Zara, Massimo Dutti, H&M, Reserved i COS imaju status `coming_soon` i baza odbija uvoz za njih. Status se menja u `active` migracijom, tek kada postoji dozvola za podatke.

## Odluke

- **Uvoz je komanda, ne stranica,** jer još nemamo administratorske uloge.
- **Zavisnost `csv-parse`:** CSV ima navodnike, zareze i nove redove unutar polja, pa ga ne čitamo ručno.
- **Katalog vide samo prijavljeni korisnici.** Menjati ga može samo ključ za uvoz.
- **Slike se učitavaju direktno od prodavnice,** pa njen server vidi IP adresu posetioca. Pre prvog pravog brenda odlučiti da li ih čuvamo kod nas.
