# FIT ID — Design system

Živi pregled: `/design-system`. Tokeni: `src/app/globals.css`.

## Principi

- Bela vodi, bež podržava, grafit nosi težinu. Nema dekorativnih gradijenata ni glass efekta.
- Veliki naslovi: Bodoni Moda (modni editorijal). Sve ostalo: Manrope. Oba fonta podržavaju č, ć, š, ž i đ.
- Ivice su skoro oštre (`--radius: 0.125rem`), a sekcije razdvajaju prostor i tanke linije umesto kartica i senki.
- Krojački metar (`tape-edge`) i tehnički crtež odeće su prepoznatljivi motiv.
- Podaci koji nisu stvarni uvek nose oznaku „Example“, „Preview“ ili „Coming soon“.
- Dok se nešto čuva, dugme dobija `pending`, a ne `disabled`. Pregledač ugašenom dugmetu oduzima fokus, pa bi korisnik tastature krenuo ispočetka.
- Dugme ili forma koja nestane posle uspeha dobija `ref={passFocusOn}` iz `src/lib/focus.ts`. Fokus tada prelazi na najbliže što je ostalo, a ne na vrh stranice.
- Forme koriste `useFormAction` umesto `useActionState`. Kada nestane veza ili server ne odgovori, forma ostaje sa porukom i unetim podacima. Lozinke se ne vraćaju u polja.

## Odluka: izvori komponenti

- **shadcn/ui (Radix)** je osnova. Kod je u našem repozitorijumu, pristupačnost dolazi iz Radix-a, a cena je da nadogradnje pratimo ručno.
- **Magic UI:** samo prilagođeni Blur Fade (`Reveal`, MIT), bez pokreta kada korisnik traži manje animacija.
- **Aceternity UI:** samo inspiracija za raspored. Kod nije kopiran.
- **Tamna tema** nije uvedena. Tokeni omogućavaju da se doda kasnije.

## Zavisnosti

| Paket | Razlog |
|---|---|
| `radix-ui`, `class-variance-authority`, `cn`, `shadcn`, `tw-animate-css` | Osnova shadcn/ui komponenti |
| `lucide-react` | Ikonice |
| `motion` | Animacija pri skrolovanju |
| `@playwright/test`, `playwright-core`, `@axe-core/playwright` | Testovi u browseru i provera pristupačnosti |

TypeScript je na 6.0 i ESLint na 9, jer paketi koje koristi `eslint-config-next` još ne podržavaju novije glavne verzije.
