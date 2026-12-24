# FIT ID — Live mirror (odeća uživo pred kamerom)

Stranica `/app/try-on/live`. Korisnik stane pred kameru, a odeća prati njegovo telo: sve vrste odeće izgledaju kao prava tkanina. Obuća nije podržana. Besplatno je, radi i na javnom sajtu, jer sve računa uređaj korisnika.

## Kako radi

1. Pregledač traži dozvolu i pali kameru. Slika se vidi odmah.
2. [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) (Apache 2.0) nalazi ramena, laktove, kukove, kolena i šake.
3. `shape.ts` od tih tačaka pravi oblik odeće, a `draw.ts` ga crta preko slike.
4. Šake i podlaktice ispred tela ostaju vidljive.

**Veličina menja crtež:** širina je odnos obima komada i obima tela, a dužina se računa iz dužine komada i širine tvojih ramena. Bez mera se koristi kroj. Granice sprečavaju besmislene oblike.

| Fajl u `src/lib/live-try-on` | Uloga |
|---|---|
| `pose.ts` | Tačke tela i umirivanje podrhtavanja |
| `fit.ts` | Širina i dužina iz mera |
| `garments.ts` | Slike odeće i zglobovi osobe koja je nosi |
| `shape.ts` | Oblik šest kategorija odeće |
| `person-mask.ts` | AI maska: šta je kosa i lice, koža, odeća i pozadina |
| `silhouette.ts` | Širina tela, okovratnik i dužina starih rukava, iz maske |
| `photo-fit.ts` | Premeštanje odeće sa tela na slici na telo korisnika |
| `photo-layer.ts`, `shaders.ts` | Sastavljanje slike na grafičkoj kartici (WebGL 2) |
| `light.ts` | Svetlo i nijansa prostorije na odeći |
| `draw.ts`, `colors.ts` | Crtanje, redosled slojeva i boje |
| `pose-model.ts` | Učitavanje modela, prelazak na procesor kada je grafika spora |

## Prava odeća umesto crteža

Odeća nije slikana na podlozi, nego **na telu** AI osobe (`docs/IMAGE_CREDITS.md`). Zato već ima pravi pad i nabore. Zna se gde su toj osobi ramena, laktovi i kukovi, pa se svaki deo premešta na iste tačke korisnika.

1. `pose_landmarker_lite` nalazi zglobove, a `selfie_multiclass` (oba MediaPipe, Apache 2.0) deli sliku na kosu, lice, kožu, odeću i pozadinu.
2. Iz maske se meri širina tela levo i desno, visina okovratnika i dokle idu stari rukavi. Odeća nikad nije uža od tela.
3. Kosa, lice i šake su uvek ispred. Duga kosa pada preko majice.
4. Stara odeća koja viri spolja briše se bojom pozadine pored nje. Između ruke i tela pozadina se ne vidi, pa se tu širi nova tkanina.
5. Dodaju se senke od brade, rukava i šaka, svetlo sa stare odeće i blagi šum kamere.

Slika u `public/garments` ima šest kvadrata u nijansama sive:

| | Prvi | Drugi | Treći |
|---|---|---|---|
| **Gore** | Svetlo i senke tkanine | Trup | Rukavi |
| **Dole** | Otvor za vrat | Mekoća šava na ramenu | Prazno |

- Maske čuvaju **udaljenost do ivice**: polovina sive je sama ivica. Zato su čuvane bez gubitaka.
- Boja se dodaje pri crtanju, pa jedna slika služi za sve boje.
- `photoFor` određuje sliku po kategoriji: majica, košulja, džemper, duks („hoodie“ ili „hooded“ u nazivu), kaput, haljina i pantalone. Zato rolka ili trenč izgledaju kao osnovni džemper i kaput. To piše i na stranici.
- **Pantalone** prate kukove, kolena i članke. Počinju ispod stare majice, čiji kraj se prepoznaje po promeni boje. Dok korisnik sedi, stranica ga zamoli da ustane.
- **Kaput i haljina bez rukava** ostavljaju vidljivo ono što je ispod: u izrezu kaputa i na ramenima.
- Nova slika dobija nov broj u nazivu, jer pregledač staru čuva godinu dana.
- Kada WebGL 2 ne radi ili se nešto ne učita, prikazuje se crtež, i to piše na stranici.
- **Spor uređaj:** maska se računa ređe, a između se pomera zajedno sa telom. Slika je najviše 960 tačaka po dužoj strani.

## Privatnost

- **Slika sa kamere ne napušta uređaj** i nigde se ne čuva. Fotografiju korisnik sam čuva na svoj uređaj.
- Kamera se gasi kada se stranica napusti ili sakrije.
- Program i model se učitavaju sa našeg sajta, ne od Google-a (`public/vision`, `scripts/copy-vision.mjs`).
- **Biblioteka je namerno na verziji 0.10.35.** Od verzije 1.0 šalje Google-u podatke o korišćenju i traži saglasnost svakog korisnika. Ne podiži je bez te odluke.
- Pravilo `connect-src 'self'` u `next.config.ts` zabranjuje pregledaču da šalje bilo šta van našeg sajta. Test proverava i jedno i drugo.

## Ograničenja

- Prikaz je AI tkanina po kategoriji, boji i merama, a ne slika pravog komada. Nije dokaz pristajanja, i to piše na stranici.
- Najbolje izgleda preko uske odeće. Dugačka stara majica viri ispod nove, a preko dugih rukava majica izgleda kao da je obučena preko njih.
- Bez grafičkog ubrzanja radi sporo: na našoj mašini bez grafičke kartice 2–4 slike u sekundi. Na telefonu nije izmereno.
- Okrenuto telo i brzi pokreti su slabiji od mirnog stajanja spreda.
- Najbolje radi kada osoba stoji licem ka kameri. Za pantalone moraju da se vide noge.
- Jedna osoba u kadru. Dugačka kosa ostaje iza odeće.
- Prvo pokretanje preuzima oko 35 MB. Posle toga pregledač čuva fajlove.
- Obuća nije podržana.
- Isprobano na fotografijama i snimku tri osobe u Chromium pregledaču. Vlasnik je potvrdio da radi i na njegovom telefonu (23. decembar 2026, model nije zabeležen). **Drugi telefoni i Safari još nisu isprobani.**
