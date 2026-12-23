# FIT ID — Smart Size, pravila verzija 1

## Važno ograničenje

Brojevi u `src/lib/sizing/rules.ts` su **naša početna procena**. Nisu provereni na stvarnim kupovinama niti sa krojačem. Pre javnog puštanja treba ih proveriti na pravim komadima i ljudima. „Confidence“ govori koliko su podaci potpuni, a ne kolika je verovatnoća da će komad pristajati.

## Kako radi

1. **Komocija (ease)** = mera komada − mera tela.
2. **Željena komocija** zavisi od kategorije i nivoa: slim 0, regular 1, relaxed 2, oversized 3. Nivo je prosek kroja komada i tvog željenog kroja. „Closer“ oduzima 0,5, a „Looser“ dodaje 0,5.
3. **Pretesne veličine otpadaju.** Rastegljivost spušta granicu za 2, 5 ili 10% obima tela, osim kod ramena.
4. **Najbolja je veličina sa najmanjim prosečnim odstupanjem.** Preusko se računa 1,5 puta strože od preširokog, a tačno nerešen rezultat ide širem komadu.
5. Ako je i najmanja veličina prevelika, ili najveća pretesna, veličina se ne predlaže.

| Kategorija | Mora da postoji | Poredi se i |
|---|---|---|
| Jakne, džemperi, majice | grudi | ramena |
| Košulje | grudi | ramena, vrat ako je poznat |
| Haljine | grudi | struk, kukovi |
| Pantalone | struk | kukovi, butina |
| Obuća | nije podržano | nemamo meru stopala |

Dužina rukava i nogavica ne utiče na veličinu. Samo se prikazuje napomena kada razlika nije uobičajena.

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

## Povratna informacija

„Tried it on?“ čuva odgovor po veličini i menja predlog **samo za taj proizvod i tog korisnika**:

- „Too small“ odbacuje tu i manje veličine, „Too large“ tu i veće.
- „Fits well“ ima prednost nad pravilima.
- „Fits differently“ spušta pouzdanost.

Odgovori se ne koriste za druge korisnike ni za obuku modela.

## Šta se čuva

- `fit_recommendations`: poslednji predlog po proizvodu, pouzdanost, šifre razloga i verzija pravila. **Telesne mere se ne kopiraju.** Prikaz se uvek računa iznova iz trenutnih mera.
- `fit_feedback`: odgovori korisnika.

Obe tabele imaju RLS i testirane su sa dva naloga.

## Razlike u odnosu na `DATABASE_SCHEMA.md`

- `fit_feedback` je posebna tabela, a ne kolona u `wardrobe_items`. Tako odgovor može da se da i za komad koji je samo isproban, i pre nego što garderoba postoji.
- `fit_recommendations` nema `variant_id`, jer predlog važi za veličinu u svim bojama.

## Promena pravila

Promeni `rules.ts`, povećaj `RULES_VERSION`, ručno izračunaj primere i tek onda ispravi testove.
