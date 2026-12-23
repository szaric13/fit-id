# FIT ID — Konačna specifikacija proizvoda

**Tagline:** Your body. Your fit. Your wardrobe.  
**Verzija izvora:** 2.0  
**Datum izvornog PDF-a:** 8. decembar 2026.  
**Namena:** Glavni proizvodni i funkcionalni zahtev za razvoj FIT ID-a.

> FIT ID je platforma koja povezuje digitalni profil tela korisnika sa proizvodima iz različitih modnih prodavnica. Korisnik jednom napravi Fit ID, zatim istražuje brendove, bira konkretan komad odeće, dobija preporuku veličine i može da generiše vizuelni prikaz odeće na sebi.

## Vizuelna referenca

![FIT ID konceptualna vizuelna tabla](assets/fit-id-visual-reference.png)

Ovo je konceptualni moodboard za identitet, ekrane i raspored sadržaja. To nije gotov UI, funkcionalan prototip niti dokaz da su brendovi zaista integrisani. Tekstualni zahtevi u ovom dokumentu imaju prednost nad sitnim natpisima na generisanoj slici.

## 1. Vizija proizvoda i osnovno obećanje

FIT ID povezuje digitalni profil tela korisnika sa proizvodima iz različitih modnih prodavnica. Korisnik jednom napravi Fit ID, istražuje brendove, bira konkretan komad odeće, dobija preporuku veličine i, u kasnijoj fazi, generiše vizuelni prikaz odeće na sebi.

**Osnovno obećanje:** jedan profil, više prodavnica, manje nagađanja oko veličine i jednostavnije online isprobavanje.

### Glavni moduli

| Modul | Šta radi | Prioritet |
|---|---|---|
| Accounts & Authentication | Registracija, potvrda emaila, login, logout, reset lozinke, upravljanje sesijama. | Obavezno za MVP |
| My Fit ID | Profil, visina, težina, telesne mere, preferirani kroj i podešavanja. | Obavezno za MVP |
| Explore Brands | Izbor brendova i pregled proizvoda iz povezanih prodavnica. | Osnovna verzija u MVP-u |
| Product Catalog | Katalog, slike, kategorije, veličine, cene i dostupnost. | Obavezno za MVP |
| Smart Size | Preporuka veličine na osnovu mera tela i konkretnog proizvoda. | Obavezno za MVP |
| Virtual Try-On | AI generisanje vizuelnog prikaza odeće na korisniku. | Sledeća faza |
| My Wardrobe | Sačuvani i kupljeni komadi, veličine, beleške i kombinacije. | MVP osnovno |
| Merchant Portal | Prodavnice upravljaju katalogom, veličinama i integracijom. | Kasnija faza |
| Admin Panel | Upravljanje sistemom, prodavnicama, prijavama i logovima. | Osnovni admin kasnije |

## 2. Korisnički tok — od naloga do isprobavanja

| Korak | Akcija korisnika | Odgovor sistema |
|---|---|---|
| 1 | Otvara FIT ID i bira Create account. | Prikazuje registracionu formu. |
| 2 | Registruje se emailom i lozinkom. | Kreira nalog i šalje email potvrde. |
| 3 | Potvrđuje email i prijavljuje se. | Otvara onboarding i dashboard. |
| 4 | Popunjava Fit ID profil. | Validira i čuva mere u bazi. |
| 5 | Otvara Explore Brands. | Prikazuje povezane prodavnice i katalog. |
| 6 | Bira brend, kategoriju i proizvod. | Prikazuje detalje, slike, veličine i dostupnost. |
| 7 | Klikne Find my size / Try with FIT ID. | Računa preporuku veličine i po izboru pokreće AI obradu. |
| 8 | Čuva proizvod ili rezultat. | Upisuje stavku u garderobu/istoriju. |
| 9 | Odjavljuje se i kasnije vraća. | Nakon ponovne prijave učitava iste podatke iz baze. |

## 3. Registracija, prijava, odjava i nalog

### Registracija — Sign up

- Obavezna polja: email, lozinka i potvrda lozinke; prikazno ime može biti obavezno ili dodato tokom onboarding-a.
- Validacija email formata, snage lozinke i jedinstvenosti naloga.
- Prihvatanje Uslova korišćenja i potvrda da je korisnik pročitao Politiku privatnosti.
- Marketing saglasnost je odvojena i opciona.
- Email verifikacija; korisnik dobija link za potvrdu.
- Posle potvrde emaila korisnik može da se prijavi i kreira Fit ID.

### Login — prijava

- Email + lozinka, prikaz/sakrivanje lozinke i Forgot password.
- Bezbedna poruka o neuspešnoj prijavi koja ne otkriva da li email postoji.
- Uspešna prijava vodi na dashboard ili prethodno traženu stranicu.
- Privatne stranice su dostupne samo autentifikovanim korisnicima.

### Logout — odjava

- Dostupna iz korisničkog menija i Settings.
- Opoziva ili završava aktivnu sesiju i uklanja privatno stanje iz aplikacije.
- Preusmerava na javnu početnu stranicu ili login.
- Back dugme ne sme vratiti pristup privatnim podacima.
- Opcija Log out from all devices može biti dostupna u bezbednosnim podešavanjima.

### Ostale funkcije naloga

- Reset lozinke putem jednokratnog, vremenski ograničenog linka.
- Promena emaila uz potvrdu nove adrese i promena lozinke.
- Pregled aktivnih sesija, odjava sa drugih uređaja.
- Izvoz podataka, deaktivacija i zahtev za brisanje naloga.

**Implementaciona napomena:** koristiti Supabase Auth ili provereni identity servis. Ne praviti sopstveni sistem za čuvanje lozinki. Lozinke se ne smeju čuvati u običnom tekstu.

## 4. My Fit ID — profil tela

### Podaci profila

- Prikazno ime, visina, težina, preferirane jedinice (cm/kg ili in/lb).
- Preferirani fit: slim, regular, relaxed ili oversized.
- Preferirana udobnost: uži, standardni ili komotniji osećaj.
- Datum poslednjeg ažuriranja profila i mera.

### Mere tela

| Mera | Napomena |
|---|---|
| Grudi | Obim preko najšireg dela grudi. |
| Struk | Obim na definisanoj poziciji struka. |
| Kukovi | Obim preko najšireg dela kukova. |
| Unutrašnja dužina noge | Od prepona do željene tačke članka. |
| Širina ramena | Između definisanih tačaka ramena. |
| Dužina ruke | Od ramena do zgloba. |
| Dodatne mere | Vrat, butina, list i druge mere prema kategoriji odeće. |

- Svaka mera ima vrednost, jedinicu, izvor (ručno uneta ili procenjena), datum i oznaku pouzdanosti.
- Korisnik može menjati ili brisati mere; aplikacija prikazuje uputstvo kako ih pravilno izmeriti.
- Body Scan fotografijama uvoditi tek kasnije, uz eksplicitnu saglasnost i jasno označavanje da su dobijene mere procene.

## 5. Explore Brands — povezivanje Zare i drugih prodavnica

Ovo je centralna discovery funkcija. Korisnik u FIT ID-u bira prodavnicu/brend, pretražuje dostupne proizvode i otvara detalje bez potrebe da ručno traži fotografije po internetu.

### Izbor brendova

- Stranica Explore Brands prikazuje kartice brendova: ZARA, Massimo Dutti, H&M, Reserved, COS i druge prodavnice koje su stvarno povezane.
- Korisnik bira tržište/državu (npr. Srbija ili Španija), jer katalog, cena i zalihe mogu biti različiti.
- Filteri: muškarci/žene, kategorija, veličina, boja, cena, kroj, dostupnost.
- Brend koji još nije povezan može se prikazati kao Coming soon, ali ne sme se lažno predstavljati kao aktivna integracija.

### Kako se proizvodi preuzimaju

| Način | Opis | Napomena |
|---|---|---|
| Zvanični API | Prodavnica dozvoli FIT ID-u pristup katalogu, slikama, varijantama i zalihama. | Najpoželjnije rešenje. |
| Product feed | Prodavnica šalje CSV/XML/JSON feed ili ga objavljuje za partnere. | Dobar put za MVP i sinhronizaciju. |
| Merchant portal | Prodavnica ručno uvozi CSV ili unosi proizvode u FIT ID. | Može se koristiti pre automatske integracije. |
| Custom connector | Poseban konektor za platformu ili prodavnicu. | Koristiti samo uz odobren pristup i u skladu sa uslovima. |

**Posebno za ZARU:** ne pretpostavljati da postoji otvoren javni API. Za komercijalnu upotrebu tražiti partnerstvo, odobren feed ili dozvoljen pristup. Ne zasnivati proizvod na neovlašćenom scrapingu sajta.

### Podaci koje konektor treba da preuzme

- Product ID, naziv, opis, brend, kategorija i URL originalnog proizvoda.
- Slike proizvoda i alt tekst; uz dozvolu za prikaz i obradu.
- Dostupne veličine/varijante, boja i SKU.
- Cena, valuta, tržište/država i stanje dostupnosti.
- Tabela mera konkretnog komada po veličini, ako je prodavnica dostavlja.
- Kroj, sastav materijala i rastegljivost, ako su podaci dostupni.
- Vreme poslednje sinhronizacije i izvor podataka.

Ako prodavnica ne dostavlja podatke o merama komada, FIT ID ne sme da izmisli te mere. U tom slučaju preporuka veličine mora biti označena kao ograničena ili nedostupna.

## 6. Product Catalog — katalog i detalji proizvoda

- Grid proizvoda sa fotografijom, nazivom, brendom, cenom i dostupnošću.
- Detaljna stranica sa galerijom, opisom, bojama, veličinama i linkom ka originalnoj prodavnici.
- Izbor tržišta i valute; ne mešati zalihe različitih zemalja.
- Filteri i sortiranje po ceni, kategoriji, boji, brendu i dostupnosti.
- Dugmad: Find my size, Try with FIT ID, Save to wishlist, Add to wardrobe i View at store.
- Prikaz datuma poslednjeg osvežavanja dostupnosti.

## 7. Smart Size Engine — preporuka veličine

Smart Size poredi mere korisnika sa merama konkretnog komada odeće, a ne samo sa generičkom oznakom S/M/L.

### Ulazni podaci

- Korisničke mere i preferirani način nošenja.
- Mere konkretnog proizvoda po veličini.
- Kroj, materijal i rastegljivost.
- Kategorija odeće i pravila komocije (ease).
- Prethodna iskustva korisnika sa istim brendom ili modelom, ako postoje.

### Izlaz

- Preporučena veličina i alternativna veličina.
- Objašnjenje koje mere najviše utiču na preporuku.
- Nivo pouzdanosti (npr. visok/srednji/nizak) i upozorenje kada podaci nedostaju.
- Mogućnost povratne informacije nakon kupovine: taman, malo, veliko ili drugačije od očekivanog.

Ne obećavati savršeno pristajanje. Kvalitet preporuke zavisi od tačnosti podataka koje dostavlja brend i od pravilno unetih mera korisnika.

## 8. Virtual Try-On — AI isprobavanje

### Tok

| Korak | Šta se dešava |
|---|---|
| 1. Izbor korisnika | Korisnik bira fotografiju ili je dodaje uz uputstvo za pozu i osvetljenje. |
| 2. Izbor proizvoda | FIT ID uzima odobrenu fotografiju konkretnog komada iz kataloga. |
| 3. Provera | Backend proverava saglasnost, format slike, dozvole i ograničenja. |
| 4. AI obrada | Model obrađuje fotografiju osobe i odeće i generiše vizuelnu simulaciju. |
| 5. Rezultat | Korisnik vidi rezultat, preporučenu veličinu i upozorenje da slika nije garancija pristajanja. |
| 6. Čuvanje | Korisnik bira da li čuva rezultat u istoriji ili ga briše. |

### Kvalitet i ograničenja

- Očuvati identitet korisnika i važne detalje odeće koliko model može.
- Prikazati da je rezultat AI simulacija, ne fotografija stvarnog nošenja.
- Ne koristiti generisanu sliku kao dokaz stvarnih dimenzija ili fit-a.
- Obrada ide preko server-side AI servisa; API ključevi ne smeju biti u browser-u.
- Koristiti red čekanja, status obrade, retry i limite troškova.

## 9. My Wardrobe, Wishlist i istorija

- My Wardrobe čuva kupljene i korisnikove komade: proizvod, veličinu, boju, datum kupovine i belešku o pristajanju.
- Wishlist čuva proizvode koje korisnik želi da kupi, ali još nije kupio.
- Outfits omogućava kombinovanje sačuvanih komada u odevne kombinacije.
- History prikazuje preporuke veličina i sesije virtuelnog isprobavanja.
- Korisnik može ukloniti stavku, izmeniti veličinu i obrisati rezultat isprobavanja.

## 10. Baza podataka — predložene tabele

| Tabela | Namena / ključna polja |
|---|---|
| `auth.users` | Supabase Auth identitet, email i autentifikacija; ne praviti duplikat lozinke. |
| `profiles` | `user_id`, `display_name`, `units`, `preferences`, `created_at`, `updated_at`. |
| `body_profiles` | `user_id`, `height`, `weight`, `preferred_fit`, `updated_at`. |
| `body_measurements` | `user_id`, `type`, `value`, `unit`, `source`, `confidence`, `measured_at`. |
| `user_consents` | `user_id`, `consent_type`, `version`, `granted_at`, `withdrawn_at`. |
| `brands` | `name`, `website`, `status`, `integration_type`, `market`. |
| `merchants` | partner account, `owner_user_id`, `status`, API settings. |
| `products` | `brand_id`, `merchant_id`, `external_id`, `name`, `category`, `description`, URL, market. |
| `product_images` | `product_id`, storage path/source URL, image type, rights/source metadata. |
| `product_variants` | `product_id`, SKU, size, color, price, currency, availability. |
| `product_measurements` | `variant_id`, `measurement_type`, `value`, `unit`. |
| `fit_recommendations` | `user_id`, `product_id`, `variant_id`, result, confidence, explanation. |
| `try_on_sessions` | `user_id`, `product_id`, status, input/output storage path, timestamps. |
| `wardrobe_items` | `user_id`, `product_id`, size, status, fit_feedback, purchased_at. |
| `wishlist_items` | `user_id`, `product_id`, `created_at`. |
| `outfits` / `outfit_items` | Korisničke kombinacije i stavke u njima. |
| `sync_jobs` | `brand_id`, status, `started_at`, `finished_at`, error summary. |
| `audit_logs` | actor, action, resource, timestamp; bez nepotrebnih privatnih sadržaja. |

Svi korisnički podaci moraju biti vezani za autentifikovani user ID. Uključiti Row Level Security (RLS), tako da korisnik vidi samo svoje profile, mere, fotografije, garderobu, wishlist i istoriju.

## 11. Tehnička arhitektura

| Sloj | Predlog tehnologije | Odgovornost |
|---|---|---|
| Web | Next.js + TypeScript + Tailwind CSS | Web aplikacija i responsive UI. |
| Mobile | Expo + React Native | iOS/Android aplikacija, kasnija faza. |
| Auth + DB | Supabase Auth + PostgreSQL | Nalozi, sesije, baza i RLS. |
| Storage | Supabase Storage ili ekvivalent | Privatne slike i AI rezultati. |
| Backend | Python + FastAPI ili Node.js | API, validacija, integracije i poslovna logika. |
| AI | Postojeći Virtual Try-On model/API | Generisanje prikaza i obrada fotografija. |
| Hosting | Vercel + backend hosting | Objava i skaliranje. |
| Code | Git + GitHub | Verzionisanje i saradnja. |

### Product Sync Engine

- Svaki brend ima konektor koji prevodi podatke u jedinstveni FIT ID format.
- Sinhronizacija može biti periodična ili pokrenuta webhook-om.
- Čuvati external product ID, SKU i market da bi ažuriranje pogodilo pravi proizvod i tržište.
- Pratiti greške, vreme poslednjeg uspešnog sync-a i broj promenjenih proizvoda.
- Uklonjene ili nedostupne proizvode označiti kao neaktivne; ne brisati istoriju kupovine korisnika.

## 12. Admin i Merchant portal

### Merchant portal

- Partner prodavnica upravlja svojim proizvodima i veličinama.
- CSV uvoz u prvoj verziji; API/feed integracija u kasnijoj.
- Pregled nepotpunih tabela mera i neuspelih sinhronizacija.
- Upravljanje API ključevima, opoziv pristupa i webhook podešavanja.
- Agregirane statistike korišćenja, bez nepotrebnog pristupa ličnim podacima kupaca.

### Admin panel

- Pregled korisnika, partnera, brendova i statusa integracija.
- Aktiviranje/suspenzija prodavnica i pregled grešaka.
- Upravljanje kategorijama i pravilima Smart Size.
- Audit log svih važnih administratorskih akcija.
- Ograničen pristup fotografijama i ličnim podacima; pristup samo kada je opravdan i evidentiran.

## 13. Bezbednost i privatnost

- HTTPS za sav saobraćaj; tajne i API ključevi samo na serveru.
- RLS za sve privatne tabele i autorizacija na backend-u.
- Privatni storage i kratkotrajni potpisani URL-ovi za fotografije.
- Rate limiting, validacija ulaza, zaštita od zloupotrebe i bezbedno rukovanje upload-ima.
- Jasna Politika privatnosti, Uslovi korišćenja i evidencija saglasnosti.
- Odvojena saglasnost za fotografije i AI obradu kada je potrebna.
- Korisnik može da pristupi, ispravi, izveze i obriše svoje podatke.
- Definisati rokove čuvanja fotografija, AI rezultata i logova.
- Procena pravnih obaveza i DPIA pre komercijalnog puštanja; proveriti GDPR i lokalne propise.

Fotografije tela i mere su lični podaci i zahtevaju posebno pažljivo postupanje. Ne koristiti ih za treniranje modela ili druge sekundarne svrhe bez odgovarajućeg pravnog osnova, transparentnosti i potrebnih dozvola.

## 14. MVP — šta prvo zaista pravimo

| Faza | Isporuka | Šta ne radimo još |
|---|---|---|
| 1. Osnova | Next.js projekat, dizajn sistem, landing, navigacija. | Nema AI modela. |
| 2. Nalozi | Registracija, email potvrda, login, logout, reset lozinke. | Nema društvenih funkcija. |
| 3. Fit ID | Profil, ručni unos mera, podešavanja i trajno čuvanje. | Body scan ostaje za kasnije. |
| 4. Katalog | Testni proizvodi + CSV import + Explore Brands ekran. | Nema neodobrenog scrapinga. |
| 5. Smart Size | Pravila preporuke na osnovu unetih mera proizvoda i korisnika. | Nema obećanja savršenog fit-a. |
| 6. Wardrobe | Wishlist, My Wardrobe i povratna informacija. | Napredni outfit AI kasnije. |
| 7. Virtual Try-On | Integracija postojećeg modela/API-ja i čuvanje sesije. | Ne treniramo model od nule. |
| 8. Partner pilot | Jedna dozvoljena prodavnica, feed/API i demo integracija. | Ne povezujemo sve brendove odjednom. |

## 15. Kriterijumi prihvatanja — kada je MVP spreman

- Korisnik može da se registruje, potvrdi email, prijavi, odjavi i resetuje lozinku.
- Nakon logout/login profil i mere ostaju sačuvani u bazi.
- Korisnik A ne može pristupiti podacima korisnika B.
- Korisnik može da unese, izmeni i obriše svoje mere.
- Explore Brands prikazuje samo stvarno uvezene/odobrene kataloge.
- Proizvodi prikazuju izvor, tržište i vreme poslednjeg ažuriranja.
- Smart Size prikazuje objašnjenje i upozorenje kada nema dovoljno podataka.
- Korisnik može da sačuva proizvod u wishlist ili garderobu.
- Try-On rezultat je označen kao simulacija i može se obrisati.
- Aplikacija je upotrebljiva na mobilnom i desktop browser-u.

## 16. Redosled rada i prvi tehnički zadaci

- Instalirati VS Code, Node.js LTS i Git.
- Napraviti GitHub repozitorijum `fit-id`.
- Kreirati Next.js projekat sa TypeScript-om i Tailwind CSS-om.
- Napraviti landing page i osnovnu navigaciju.
- Kreirati Supabase projekat i povezati environment varijable.
- Napraviti Auth tokove: sign up, email confirmation, login, logout i reset lozinke.
- Kreirati šemu baze i RLS politike.
- Napraviti My Fit ID forme i čuvanje profila.
- Dodati katalog testnih proizvoda i CSV import.
- Napraviti Smart Size prvu verziju i testove.
- Dodati garderobu i tek zatim integrisati AI Try-On.

Pravilo rada: razvijati jednu funkcionalnost po jednu, testirati je i tek onda nastaviti. Ne ubacivati sve module odjednom. Ne stavljati tajne ključeve ili korisničke fotografije u Git repozitorijum.

## 17. Završna definicija FIT ID-a

FIT ID je prenosivi digitalni profil tela i garderobe koji omogućava korisniku da istražuje odobrene kataloge različitih modnih prodavnica, dobija personalizovane preporuke veličina i virtuelno isprobava odabranu odeću. Platforma objedinjuje korisnički profil, kataloge brendova, Smart Size, Virtual Try-On i digitalnu garderobu u jednom iskustvu.

**Tagline:** Your body. Your fit. Your wardrobe.

**Prvi cilj:** bezbedan i funkcionalan MVP sa registracijom, login/logout sistemom, bazom, Fit ID profilom, katalogom testnih proizvoda, Smart Size preporukom i digitalnom garderobom. Nakon toga dodati odobrenu integraciju sa prvom prodavnicom i Virtual Try-On.
