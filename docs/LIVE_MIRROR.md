# FIT ID — Live mirror (odeća uživo pred kamerom)

Stranica `/app/try-on/live`. Korisnik stane pred kameru, a nacrtana odeća prati njegovo telo. Besplatno je, radi i na javnom sajtu, jer sve računa uređaj korisnika.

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
| `shape.ts` | Oblik šest kategorija odeće |
| `draw.ts`, `colors.ts` | Crtanje, senke i boje |
| `pose-model.ts` | Učitavanje modela, prelazak na procesor kada je grafika spora |

## Privatnost

- **Slika sa kamere ne napušta uređaj** i nigde se ne čuva. Fotografiju korisnik sam čuva na svoj uređaj.
- Kamera se gasi kada se stranica napusti ili sakrije.
- Program i model se učitavaju sa našeg sajta, ne od Google-a (`public/vision`, `scripts/copy-vision.mjs`).
- **Biblioteka je namerno na verziji 0.10.35.** Od verzije 1.0 šalje Google-u podatke o korišćenju i traži saglasnost svakog korisnika. Ne podiži je bez te odluke.
- Pravilo `connect-src 'self'` u `next.config.ts` zabranjuje pregledaču da šalje bilo šta van našeg sajta. Test proverava i jedno i drugo.

## Ograničenja

- Prikaz je **crtež** po kategoriji, boji i merama, a ne slika pravog komada. Nije dokaz pristajanja, i to piše na stranici.
- Najbolje radi kada osoba stoji licem ka kameri. Za pantalone moraju da se vide noge.
- Jedna osoba u kadru. Dugačka kosa ostaje iza odeće.
- Prvo pokretanje preuzima oko 20 MB. Posle toga pregledač čuva fajlove.
- Obuća nije podržana.
- Isprobano na fotografijama i snimku tri osobe u Chromium pregledaču. Vlasnik je potvrdio da radi i na njegovom telefonu (23. decembar 2026, model nije zabeležen). **Drugi telefoni i Safari još nisu isprobani.**
