# FIT ID — Prvi pravi brend

## Koga tražimo

Mali domaći brend koji sam šije ili naručuje odeću, jer on zna **mere gotovog komada**. Za početak je dovoljno 5 do 10 proizvoda.

| Izvor | Ocena |
|---|---|
| Direktan dogovor i CSV fajl | **Prvi izbor.** Besplatno, sa merama, uvoz već postoji |
| Shopify prodavnica partnera | Kasnije. Vlasnik mora da odobri pristup, a mere često nisu upisane |
| Affiliate mreže (npr. Awin) | Prijava se odobrava. Nismo našli potvrdu da feedovi sadrže mere odeće |
| Preuzimanje sa tuđih sajtova | **Ne radimo** bez dozvole |

## Poruka brendu

> Zdravo! Pravim FIT ID, aplikaciju koja kupcu predlaže veličinu tako što poredi njegove mere sa merama odeće. U razvoju je i tražim prvi domaći brend za probu. Besplatno je i nema obaveza.
>
> Trebalo bi mi 5 do 10 vaših proizvoda: naziv, cena, veličine, mere gotovog komada u cm i, ako želite, slike. Kupac bi kod svakog proizvoda imao link ka vašem sajtu.
>
> Podatke prikazujem samo uz vašu pisanu dozvolu i brišem ih kad god zatražite. Možete da pogledate kako izgleda: https://fit-id-78zv.onrender.com. Da li vas zanima?

## Dozvola (brend je potvrđuje emailom)

> Dozvoljavamo da FIT ID prikazuje naziv našeg brenda i podatke o proizvodima koje smo poslali.
> Slike proizvoda: DA / NE. AI obrada slika za virtuelno isprobavanje: DA / NE.
> Dozvolu možemo da povučemo u svakom trenutku.
> Ime, funkcija, datum:

Email sa dozvolom čuvaj kod sebe, **ne u ovom javnom repozitorijumu**. Ovo je nacrt; za ozbiljniju saradnju neka ga pregleda pravnik.

## Podaci

Šablon je `data/partner/template-rs.csv`, a kolone objašnjava `docs/CATALOG.md`. Jedan red je jedna veličina u jednoj boji.

**Merenje:** komad se položi na ravno. Širina grudi, struka, kukova i butine se množi sa dva. Mere koje brend nema ostaju prazne i ne procenjuju se.

## Kada stigne dozvola

1. Proveriti fajl sa `--dry-run`.
2. Migracijom dodati brend sa statusom `active`.
3. Odlučiti da li se slike čuvaju kod nas, jer sada prodavnica vidi IP adresu posetioca.
4. Uvesti podatke, uporediti nekoliko komada sa izvorom i tek onda objaviti.
