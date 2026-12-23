# FIT ID — Garderoba, wishlist i istorija veličina

## Šta je gde

| Stranica | Sadržaj | Tabela |
|---|---|---|
| Wardrobe | Komadi koje imaš, čekaš ili si vratio | `wardrobe_items` |
| Wishlist | Proizvodi koje razmatraš, sa cenom i tvojom veličinom | `wishlist_items` |
| Size history | Poslednji predlog Smart Size-a po proizvodu | `fit_recommendations` |

## Odluke

- **Dve vrste komada.** Komad iz kataloga bira se po veličini i boji koju proizvod zaista ima. Sopstveni komad se opisuje ručno, jer većina odeće ljudi nije u našem katalogu.
- **Ime se kopira pri čuvanju.** Kada proizvod izađe iz kataloga, komad u garderobi zadržava ime, veličinu i belešku. Wishlist tada piše „No longer in the catalog“.
- **„I bought it“** prebacuje proizvod iz wishlist-a u garderobu. Uklanjanje iz wishlist-a je unapred označeno i može da se isključi.
- **Odgovor o pristajanju** iz garderobe utiče na Smart Size za taj proizvod, i kada je komad vraćen.
- **Veličina u wishlist-u** računa se svaki put iz trenutnih mera.
- **Brisanje komada i cele istorije** traži potvrdu, jer ne može da se poništi.

## Pristup

Obe nove tabele imaju RLS: korisnik vidi i menja samo svoje redove. Test sa dva naloga proverava čitanje, izmenu, brisanje i upis u tuđe ime. Beleške i nazivi se ne upisuju u logove.

## Razlike u odnosu na `DATABASE_SCHEMA.md`

- `wardrobe_items` nema `variant_id`, već veličinu i boju kao tekst. Tako isti oblik važi i za sopstvene komade.
- `product_id` može biti prazan, zbog sopstvenih komada.
- Kombinacije odeće (`outfits`) nisu napravljene. Mapa puta ih stavlja u Fazu 8.
