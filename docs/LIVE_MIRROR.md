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
| `pose.ts` | Tačke tela, umirivanje podrhtavanja i koliko je osoba okrenuta |
| `fit.ts` | Širina i dužina iz mera |
| `garments.ts` | Slike odeće spreda i otpozadi, i zglobovi osobe koja je nosi |
| `shape.ts` | Oblik šest kategorija odeće |
| `person-mask.ts` | AI maska: šta je kosa i lice, koža, odeća i pozadina |
| `silhouette.ts` | Širina tela, okovratnik i dužina starih rukava, iz maske |
| `follower.ts` | Praćenje osobe od slike do slike: zglobovi, obris i okret |
| `arms.ts` | Poravnavanje ruku prema obrisu i pomeranje starog obrisa sa rukama |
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
- `photoFor` određuje sliku po kategoriji: majica, košulja, džemper, duks („hoodie“ ili „hooded“ u nazivu), kaput, haljina, ravne i široke pantalone („wide“ u nazivu). Zato rolka ili trenč izgledaju kao osnovni džemper i kaput. To piše i na stranici.
- **Pantalone** prate kukove, kolena i članke. Počinju ispod stare majice, čiji kraj se prepoznaje po promeni boje. Dok korisnik sedi, stranica ga zamoli da ustane.
- **Kaput i haljina bez rukava** ostavljaju vidljivo ono što je ispod: u izrezu kaputa i na ramenima.
- Nova slika dobija nov broj u nazivu, jer pregledač staru čuva godinu dana.
- Kada WebGL 2 ne radi ili se nešto ne učita, prikazuje se crtež, i to piše na stranici.
- **Brzina:** `pace.ts` meri koliko traje jedna slika. Ako traje duže od 40 ms, posao se smanjuje, kao što piše u delu „Pokret“. Kvalitet se ne vraća nazad, jer slika koja menja oštrinu smeta više.
- **Merenje na telefonu:** `/app/try-on/live?speed=1` ispod slike ispisuje broj slika u sekundi i trajanje svakog koraka.

## Okretanje

Kad se osoba okrene, okreće se i odeća, a otpozadi se vidi prava poleđina.

1. **Ugao** se računa iz 3D zglobova koje model daje u metrima. Dubina iz same slike nije dobra: za 30° javlja 71°. Na dve 3D osobe okrenute za poznat ugao greška je najčešće bila do 12°, a najveća 28°.
2. **Svaki komad ima dve slike**, `garmentPhotos` i `garmentBacks`. Od pola kruga se koristi druga. Levo i desno tada znače ono što vidi kamera (`asSeen`), pa za leđa važi isti kod kao za grudi.
3. **Telo je odozgo elipsa.** Tkanina klizi oko nje (`spot` u `photo-fit.ts`), a sa druge ivice se pojavljuje suprotna strana. Obe strane dele istu širinu i porub, da se između njih ne vidi pukotina.
4. **Ruke i noge:** bliža ide preko tela, dalja iza njega.
5. Iz profila se širina meri po obrisu cele osobe, jer ruka zaklanja trup.

## Pokret

Odeća i obris moraju da pripadaju istoj slici, inače iza ruke ostaju rupe i stara odeća.

- **Obris se računa za svaku sliku.** Ako uređaj ne stiže 25 slika u sekundi, prvo se smanjuje rezolucija (960, 720, 540), a tek na kraju se obris računa za svaku drugu.
- **Stariji obris se pomera**: telo sa telom, a svaki deo ruke za sebe (`moveMask`).
- **Ruke se poravnavaju prema obrisu** (`readArmShifts`), jer model kasni za brzom rukom i promaši lakat.
- **Koža ruke** ispred odeće traži se i dalje od linije modela, ali samo kad na toj liniji nema kože (`armSkin`). Inače bi se video i go stomak.
- **Širina trupa** se ne meri dok je ruka ispred njega, da odeća ne „diše“.
- **Ruka iza tela** ne crta se preko njega. Prednja i zadnja strana se menjaju tek kad se jasno pređe 90°.

Proba u pokretu koristi 3D osobu sa poznatim položajem ruku i kratak snimak plesačice (Apache 2.0, TensorFlow.js). Snimci nisu u projektu.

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
- Najtačnije je spreda i otpozadi. Tačno iz profila oblik je procena, pa kuk pantalona i duga stara odeća mogu da vire. Brzi pokreti su slabiji od mirnog stajanja.
- Osobu sa kapuljačom na glavi model otpozadi može da zameni za prednju stranu, jer ne vidi kosu ni uši.
- Za pantalone moraju da se vide noge.
- Jedna osoba u kadru. Dugačka kosa ostaje iza odeće.
- Prvo pokretanje preuzima oko 26 MB (izmereno 31. decembra 2026), od čega 16 MB maska osobe. Na vezi od 20 Mb/s to traje oko 14 sekundi. Posle toga pregledač čuva fajlove.
- Obuća nije podržana.
- Okretanje je isprobano na 3D osobi kroz ceo krug i na slikama ljudi otpozadi, ali ne na snimku prave osobe koja se okreće.
- Isprobano na fotografijama i snimku tri osobe u Chromium pregledaču. Vlasnik je potvrdio da radi i na njegovom telefonu (23. decembar 2026, model nije zabeležen). **Drugi telefoni i Safari još nisu isprobani.**
