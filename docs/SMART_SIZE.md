# FIT ID — Smart Size, pravila verzija 3

## Važno ograničenje

Brojevi u `src/lib/sizing/rules.ts` su **naša početna procena**. Nisu provereni na stvarnim kupovinama niti sa krojačem. Pre javnog puštanja treba ih proveriti na pravim komadima i ljudima. „Confidence“ govori koliko su podaci potpuni, a ne kolika je verovatnoća da će komad pristajati.

## Kako radi

1. **Komocija (ease)** = mera komada − mera tela.
2. **Željena komocija** zavisi od kategorije i nivoa: slim 0, regular 1, relaxed 2, oversized 3. Nivo je prosek kroja komada i tvog željenog kroja. „Closer“ oduzima 0,5, a „Looser“ dodaje 0,5.
3. **Pretesne veličine otpadaju.** Rastegljivost spušta granicu za 2, 5 ili 10% obima tela, osim kod ramena.
4. **Najbolja je veličina sa najmanjim prosečnim odstupanjem.** Preusko se računa 1,5 puta strože od preširokog, a tačno nerešen rezultat ide širem komadu.
5. Ako je i najmanja veličina prevelika, ili najveća pretesna, veličina se ne predlaže. Ako neka veličina nema mere, to se navodi, jer bi baš ona mogla da odgovara.

| Kategorija | Mora da postoji | Poredi se i |
|---|---|---|
| Jakne, džemperi, majice | grudi | ramena |
| Košulje | grudi | ramena, vrat ako je poznat |
| Haljine | grudi | struk, kukovi |
| Pantalone | struk | kukovi, butina |
| Obuća | nije podržano | nemamo meru stopala |

Dužina rukava i nogavica ne utiče na širinu koja se predlaže. Prikazuje se napomena kada razlika nije uobičajena. Odlučuje samo između veličina iste širine, kao što su 32/30 i 32/34. Ako tvoja dužina nije poznata, to piše uz predlog, a pouzdanost je najviše Medium.

## Pouzdanost

Počinje kao **High**. Pada na **Medium** kada nedostaje mera, kada mera nije pažljivo uzeta, kada su dve veličine skoro iste ili kada rastegljivost nije poznata. Pada na **Low** kada je glavna mera procenjena odokativno ili je poređeno manje od pola mera. Pantalone su najviše Medium, jer ne znamo na kojoj visini stoje.

## Ručno provereni primeri

Isti primeri su u `tests/smart-size.unit.ts`.

**1. Regular košulja, bez posebnih želja.** Telo: grudi 94, ramena 44. Željeno: grudi +12, ramena +1.

| Veličina | Grudi | Ramena | Račun | Odstupanje |
|---|---|---|---|---|
| M | 102 (+8) | 44,2 (+0,2) | (2·4·1,5 + 0,8·1,5) / 3 | 4,4 |
| **L** | 106 (+12) | 45,4 (+1,4) | (0 + 0,4) / 3 | **0,13** |
| XL | 110 (+16) | 46,6 (+2,6) | (2·4 + 1,6) / 3 | 3,2 |

S nije pretesna (+4 je granica), ali joj je odstupanje 9. Rezultat: **L**, alternativa XL.

**2. Slim košulja, a želiš regular.** Telo: grudi 97,5, ramena 44. Željeno: grudi +10, ramena +0,5. L ima 1,8, a XL 2,37. Razlika je manja od 1, pa je rezultat **L** uz napomenu da si između L i XL.

**3. Pantalone.** Telo: struk 79, kukovi 100, butina 56. Veličina 46 je pretesna u kukovima (98). Veličina 48 je u struku šira za 5, a 50 za 9, što je previše. Rezultat: **48**, bez alternative.

Ovaj primer je otkrio lošu prvu procenu: tražili smo previše komocije u kukovima, pa je predlog bio 50.

**4. Pantalone šireg kroja (relaxed).** Telo: struk 70, kukovi 96, butina 57. Željeno: struk +2, kukovi +10, butina +10. Težine su 3, 1 i 1.

| Veličina | Struk | Kukovi | Butina | Račun | Odstupanje |
|---|---|---|---|---|---|
| **38** | 74 (+4) | 102 (+6) | 66 (+9) | (3·2 + 4·1,5 + 1·1,5) / 5 | **2,7** |
| 40 | 78 (+8) | 106 (+10) | 68 (+11) | (3·6 + 0 + 1) / 5 | 3,8 |

U verziji 1 struk i kukovi su imali istu težinu, pa je predlog bio 40, sa 8 cm viška u struku.

## Povratna informacija

„Tried it on?“ čuva odgovor po veličini i menja predlog **samo za taj proizvod i tog korisnika**:

- „Too small“ odbacuje tu i manje veličine, „Too large“ tu i veće.
- „Fits well“ ima prednost nad pravilima, i kada za tu veličinu nema mera komada ili tvojih mera. Tada se prikazuje samo tvoj odgovor, bez poređenja.
- „Fits differently“ spušta pouzdanost.
- Isti odgovor na komadu iz garderobe važi jednako, a ima prednost nad odgovorom sa stranice proizvoda.

Odgovori se ne koriste za druge korisnike ni za obuku modela.

## Šta se čuva

- `fit_recommendations`: poslednji predlog po proizvodu, pouzdanost, šifre razloga i verzija pravila. **Telesne mere se ne kopiraju.** Prikaz se uvek računa iznova iz trenutnih mera.
- `fit_feedback`: odgovori korisnika.

Obe tabele imaju RLS i testirane su sa dva naloga.

## Razlike u odnosu na `DATABASE_SCHEMA.md`

- `fit_feedback` je posebna tabela za komade koji su samo isprobani. Za komade u garderobi odgovor je u koloni `wardrobe_items.fit_feedback`, kao u dokumentu.
- `fit_recommendations` nema `variant_id`, jer predlog važi za veličinu u svim bojama.

## Promena pravila

Promeni `rules.ts`, povećaj `RULES_VERSION`, ručno izračunaj primere i tek onda ispravi testove.
