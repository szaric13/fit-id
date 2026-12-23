# Besplatan AI servis za Virtual Try-On

Pokreće otvoreni model [FASHN VTON 1.5](https://github.com/fashn-AI/fashn-vton-1.5) (Apache 2.0) na tvom računaru. Ne plaća se ni nalog ni slika, a **fotografije ne napuštaju računar**.

## Šta ti treba

- Python 3.10 ili noviji
- oko 10 GB slobodnog diska i 16 GB radne memorije (model je kod nas koristio do 6,7 GB)
- NVIDIA grafička kartica je poželjna. Bez nje radi, ali sporo.

| Računar | Vreme po slici |
|---|---|
| Naša test mašina bez grafičke kartice (4 jezgra, server procesor) | 8–9 minuta, **izmereno** |
| Kućni računar bez grafičke kartice | verovatno 30 minuta ili više, nije izmereno |
| NVIDIA kartica | znatno brže, nije izmereno |

## Instalacija (jednom)

Mac ili Linux, iz foldera `services/try-on`:

```bash
python3 -m venv venv && source venv/bin/activate
```

Windows (PowerShell), iz istog foldera:

```powershell
python -m venv venv; .\venv\Scripts\Activate.ps1
```

Zatim na svakom sistemu:

```bash
pip install -r requirements.txt
```

```bash
pip install --no-deps "https://github.com/fashn-AI/fashn-vton-1.5/archive/194a30deb69ebf9acc445a13a8695a0d85aa16ea.zip"
```

```bash
python server.py --download
```

Na Windows-u sa NVIDIA karticom prvo instaliraj PyTorch sa CUDA podrškom, po uputstvu na [pytorch.org](https://pytorch.org/get-started/locally/). Bez toga kartica ne radi.

## Pokretanje

```bash
python server.py
```

U `.env.local` aplikacije upiši `TRY_ON_PROVIDER=local` i ponovo pokreni `npm run dev`.

Brže, ali slabije: `python server.py --steps 6`. Na našoj test mašini to je bilo 2,5 minuta umesto 8–9, uz tamnije boje. Podrazumevano je 20 koraka bez kartice i 30 sa njom.

## Ograničenja

- **Najpouzdanija je odeća slikana ravno na podlozi, bez osobe.** Za slike odeće na osobi autori koriste dodatak pod NVIDIA licencom koja ne dozvoljava komercijalnu upotrebu, pa smo ga izostavili. Jedan takav primer je uspeo i bez njega, ali to nije dovoljno za pravilo.
- Pravi jednu sliku u isto vreme.
- Gotova slika čeka sat vremena, a gašenje servisa je briše.
- Prima samo pozive sa istog računara.
- **Nije za javni sajt.** Render-ovi [planovi](https://render.com/docs/compute-plans) imaju samo procesor i memoriju, pa bi za javnost bio potreban plaćen GPU server ili plaćen servis.

## Testovi

Ne treba im AI model:

```bash
python -m unittest
```
