# FIT ID — Virtual Try-On

**Stanje (23. decembar 2026):** ceo tok radi sa probnim servisom koji ne koristi AI. Pravi servis još nije izabran ni plaćen, pa **kvalitet AI slika nismo videli**. Dok `TRY_ON_PROVIDER` nije postavljen, funkcija je isključena.

## Poređenje servisa

| | FASHN Try-On v1.6 | Google Virtual Try-On | Gemini slike | FASHN VTON 1.5 kod nas |
|---|---|---|---|---|
| Namena | Isprobavanje odeće | Isprobavanje odeće | Opšte uređivanje slika | Isprobavanje odeće |
| Cena | 0,075 $ po uspešnoj slici | 0,06 $ | oko 0,03–0,13 $ (1K) | GPU server, plaća se i kad miruje |
| Početak | najmanje 100 kredita, 7,50 $ | Google Cloud nalog | Google nalog | postavljanje i održavanje |
| Trajnost | označen kao stabilan | **gasi se 15. marta 2027.** | modeli se često menjaju | zavisi od nas |
| Obuka na slikama | ne, osim uz poseban dogovor | nije potvrđeno | nije potvrđeno | ne |
| Obrada | podizvođači u SAD, Singapuru, Maleziji i Indoneziji | nije potvrđeno | nije potvrđeno | **gde mi izaberemo, i u EU** |
| Dozvola | komercijalna upotreba dozvoljena | nije provereno | nije provereno | Apache 2.0, ali model za prepoznavanje tela ima zasebnu licencu |

Izvori: [FASHN cene](https://help.fashn.ai/plans-and-pricing/api-pricing), [FASHN čuvanje podataka](https://docs.fashn.ai/api-overview/data-retention-privacy), [FASHN podizvođači](https://fashn.ai/legal/subprocessors), [FASHN uslovi](https://fashn.ai/legal/terms-of-service), [Google model](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/vto/virtual-try-on-001), [Google cene](https://cloud.google.com/vertex-ai/generative-ai/pricing), [FASHN VTON 1.5](https://github.com/fashn-AI/fashn-vton-1.5).

FASHN i Google stranice o modelima čitane su kroz pretragu, jer im ova razvojna mašina nema pristup. Pre kupovine proveri cenu i uslove direktno. Ostale servise (Kling i preprodavce) nismo uzeli u obzir, jer smo za njih našli samo nezvanične podatke.

## Preporuka

**FASHN Try-On v1.6 za zatvorenu probu**, na sopstvenim fotografijama i sa nekoliko punoletnih ljudi koji pristanu. Napravljen je baš za ovo, jeftin je za početak i ne obučava AI na slikama.

**Za javnost još nije odlučeno.** Fotografije tela bi se slale van EU. Tada biramo između FASHN-a, uz ugovor o obradi podataka i pravnu proveru, i otvorenog modela na GPU serveru u EU. Aplikacija ne zavisi od izbora: menja se samo jedan fajl.

## Kako radi

1. Korisnik daje saglasnost koja imenuje servis. Novi servis ili nov tekst traže novu saglasnost.
2. Fotografija se proverava po stvarnom sadržaju, uspravlja, smanjuje i čuva **bez lokacije i podataka o telefonu**.
3. Baza u jednom koraku proverava saglasnost, fotografiju, dozvolu za sliku proizvoda i dnevne limite, pa tek onda server šalje posao.
4. Stranica na svake tri sekunde pita da li je slika gotova. Slika se zatim prebacuje u naše privatno skladište.
5. Rezultat je označen kao AI simulacija i prikazan uz predlog Smart Size-a.

| Fajl | Uloga |
|---|---|
| `src/lib/try-on/provider.ts` | Šta svaki servis mora da ume |
| `src/lib/try-on/fashn.ts`, `demo.ts` | Pravi i probni servis |
| `src/lib/try-on/images.ts` | Provera i obrada fotografije |
| `src/lib/try-on/actions.ts` | Saglasnost, otpremanje, pokretanje, brisanje |
| `scripts/clean-try-on.mts` | Dnevno brisanje isteklih slika |

## Zaštita

- **Skladište je privatno.** Linkovi važe 10 minuta, a baza dozvoljava samo sopstvene fajlove i samo uz saglasnost.
- **Rokovi:** fotografija se briše posle 30 dana bez nove slike, rezultat posle 7 dana ako nije sačuvan. Povlačenje saglasnosti briše sve odmah.
- **Trošak:** 5 slika po korisniku i 40 ukupno dnevno, najviše oko 3 $. Brisanje slike ne vraća pokušaj. Neuspeo pokušaj se takođe broji.
- **Broj posla je potpisan,** pa niko ne može da upiše tuđ broj i preuzme tuđu sliku.
- **Proizvod se može isprobati samo ako je izvor dozvolio** AI obradu slike (`image_try_on`). Dozvola za prikaz nije dovoljna.

Limit ili hitno gašenje bez novog objavljivanja, u Supabase SQL editoru:

```sql
update public.try_on_settings set enabled = false;
```

## Isprobaj tok bez AI

1. U `.env.local` dodaj `TRY_ON_PROVIDER=demo`.
2. Uvezi proizvod sa našom ilustracijom (`.env.import` je opisan u `docs/CATALOG.md`):

```bash
npm run catalog:demo-try-on
```

## Prva prava proba

1. Otvori nalog na FASHN-u i kupi najmanji paket.
2. U `.env.local` upiši `TRY_ON_PROVIDER=fashn` i `FASHN_API_KEY`. Ključ ne šalji u chat i ne stavljaj u Git.
3. Fotografiši svoju odeću ravno na jednobojnoj podlozi. FASHN mora da otvori sliku sa interneta, pa je potrebna javna `https` adresa, na primer u javnom Supabase bucket-u.
4. Uvezi komad kroz CSV sa `image_try_on` = `yes`.
5. Zabeleži kvalitet na bar 10 slika pre odluke o javnosti.

## Pre javnog uključivanja

- Pitati FASHN koji podizvođač pokreće v1.6 i može li obrada da ostane u EU ili SAD.
- Potpisati ugovor o obradi podataka i uraditi procenu uticaja na zaštitu podataka (DPIA) sa pravnikom, za GDPR i srpski zakon.
- Zakazati dnevno čišćenje (`docs/DEPLOYMENT.md`).
- Brisanje naloga mora da obriše i fajlove. Dnevno čišćenje hvata one koji ostanu.
- Provera punoletstva je sada samo izjava korisnika.

## Ograničenja

- Obuća nije podržana.
- Ako korisnik zatvori stranicu i vrati se posle više od sat vremena, slika je kod FASHN-a već obrisana i mora da se napravi ponovo.
- Jedna fotografija po korisniku: nova zamenjuje staru.
