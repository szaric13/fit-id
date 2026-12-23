import type { ReactNode } from "react";

export type Garment =
  | "coat"
  | "jumper"
  | "shirt"
  | "tshirt"
  | "dress"
  | "trousers"
  | "shoes"
  | "hanger";

type Drawing = {
  viewBox: string;
  outline: ReactNode;
  /** Dashed lines and labels showing where the garment is measured. */
  measurements?: ReactNode;
};

const drawings: Record<Garment, Drawing> = {
  coat: {
    viewBox: "40 0 480 560",
    outline: (
      <>
        <path d="M168 104 C140 116 128 140 120 176 L74 404 L118 414 L166 232" />
        <path d="M352 104 C380 116 392 140 400 176 L446 404 L402 414 L354 232" />
        <path d="M78 386 L122 396 M442 386 L398 396" opacity=".5" />
        <path d="M218 78 L168 104 C172 150 170 192 166 232 L156 520 L262 526 L364 520 L354 232 C350 192 348 150 352 104 L302 78" />
        <path d="M218 78 C236 64 284 64 302 78 L262 226 Z" />
        <path d="M218 78 L196 132 L216 142 L208 156 L262 226 M302 78 L324 132 L304 142 L312 156 L262 226" />
        <path d="M262 226 L262 526" />
        <circle cx="274" cy="262" r="4" />
        <circle cx="274" cy="318" r="4" />
        <circle cx="274" cy="374" r="4" />
        <path d="M182 352 L230 346 L231 360 L183 366 Z M338 352 L294 346 L293 360 L337 366 Z" />
      </>
    ),
    measurements: (
      <>
        <g strokeWidth="1" strokeDasharray="4 4">
          <path d="M168 40 L352 40 M168 32 V96 M352 32 V96" />
          <path d="M420 108 L476 396 M362 104 L428 104 M452 402 L484 394" />
        </g>
        <g fill="currentColor" stroke="none" fontSize="14">
          <text x="260" y="28" textAnchor="middle">
            Shoulder
          </text>
          <text x="462" y="250">
            Sleeve
          </text>
        </g>
      </>
    ),
  },
  shirt: {
    viewBox: "40 0 480 560",
    outline: (
      <>
        <path d="M172 112 C148 120 136 140 128 172 L84 398 L124 408 L170 236" />
        <path d="M348 112 C372 120 384 140 392 172 L436 398 L396 408 L350 236" />
        <path d="M88 376 L129 386 M432 376 L391 386" />
        <path d="M220 86 L172 112 C176 156 172 196 170 236 L166 470 C200 494 226 498 260 498 C294 498 320 494 354 470 L350 236 C348 196 344 156 348 112 L300 86" />
        <path d="M220 86 C236 76 284 76 300 86 L260 122 Z" />
        <path d="M220 86 L212 118 L236 146 L260 122 L284 146 L308 118 L300 86" />
        <path d="M252 130 V498 M268 130 V498" />
        <path d="M296 206 H336 V248 L316 258 L296 248 Z" />
        <circle cx="260" cy="180" r="3" />
        <circle cx="260" cy="240" r="3" />
        <circle cx="260" cy="300" r="3" />
        <circle cx="260" cy="360" r="3" />
        <circle cx="260" cy="420" r="3" />
      </>
    ),
    measurements: (
      <>
        <g strokeWidth="1" strokeDasharray="4 4">
          <path d="M172 44 L348 44 M172 36 V104 M348 36 V104" />
          <path d="M170 276 L350 276" />
          <path d="M410 110 L466 392 M358 112 L418 108 M442 398 L474 390" />
        </g>
        <g fill="currentColor" stroke="none" fontSize="14">
          <text x="260" y="32" textAnchor="middle">
            Shoulder
          </text>
          <text x="184" y="268">
            Chest
          </text>
          <text x="450" y="248">
            Sleeve
          </text>
        </g>
      </>
    ),
  },
  jumper: {
    viewBox: "40 0 480 560",
    outline: (
      <>
        <path d="M168 112 C142 122 130 144 122 176 L80 404 L122 414 L168 240" />
        <path d="M352 112 C378 122 390 144 398 176 L440 404 L398 414 L352 240" />
        <path d="M84 382 L127 392 M436 382 L393 392" />
        <path d="M216 88 L168 112 C172 156 170 198 168 240 L164 476 H356 L352 240 C350 198 348 156 352 112 L304 88" />
        <path d="M216 88 C226 124 294 124 304 88 C284 80 236 80 216 88 Z" />
        <path d="M210 92 C222 140 298 140 310 92" />
        <path d="M165 450 H355" />
        <path
          d="M188 452 V474 M212 452 V474 M236 452 V474 M260 452 V474 M284 452 V474 M308 452 V474 M332 452 V474"
          opacity=".5"
        />
      </>
    ),
  },
  tshirt: {
    viewBox: "40 0 480 560",
    outline: (
      <>
        <path d="M218 92 L170 114 L92 212 L146 256 L172 226 L168 480 H352 L348 226 L374 256 L428 212 L350 114 L302 92" />
        <path d="M218 92 C230 132 290 132 302 92" />
        <path d="M210 96 C224 146 296 146 310 96" />
        <path d="M172 226 C174 188 174 150 170 114 M348 226 C346 188 346 150 350 114" />
        <path
          d="M100 206 L152 248 M420 206 L368 248 M168 468 H352"
          opacity=".5"
        />
      </>
    ),
  },
  dress: {
    viewBox: "40 0 480 560",
    outline: (
      <>
        <path d="M212 56 L200 116 C196 146 206 164 200 196 C196 218 204 230 200 250 C176 340 158 430 146 516 C220 532 300 532 374 516 C362 430 344 340 320 250 C316 230 324 218 320 196 C314 164 324 146 320 116 L308 56" />
        <path d="M212 56 L224 54 C232 100 288 100 296 54 L308 56" />
        <path d="M200 250 C240 258 280 258 320 250" opacity=".5" />
        <path
          d="M226 270 C212 350 200 440 194 520 M294 270 C308 350 320 440 326 520"
          opacity=".5"
        />
      </>
    ),
  },
  trousers: {
    viewBox: "40 0 480 560",
    outline: (
      <>
        <path d="M184 64 H336 L340 92 H180 Z" />
        <path d="M180 92 L152 512 L236 518 L260 214 L284 518 L368 512 L340 92" />
        <path d="M260 64 V214 M260 92 C280 120 280 156 262 172" />
        <path d="M186 100 L168 158 M334 100 L352 158" />
        <path d="M212 120 L196 514 M308 120 L324 514" opacity=".45" />
        <path d="M206 58 V98 M314 58 V98" />
        <circle cx="268" cy="78" r="3" />
      </>
    ),
  },
  shoes: {
    viewBox: "40 0 480 560",
    outline: (
      <>
        <path d="M112 222 C132 236 176 240 214 222 C238 262 280 292 330 304 C398 316 440 326 446 362 L108 362 C98 316 100 264 112 222 Z" />
        <path d="M104 362 H450 C452 374 448 382 440 382 H200 L190 394 H106 Z" />
        <path d="M214 222 C200 268 212 312 250 326 C284 334 310 324 330 304" />
        <path d="M330 304 C326 328 332 346 346 362" />
        <path d="M112 222 C122 256 124 306 118 362" opacity=".5" />
        <path d="M220 262 L250 248 M236 284 L268 268 M258 302 L292 286" />
      </>
    ),
  },
  hanger: {
    viewBox: "40 0 480 560",
    outline: (
      <>
        <path d="M236 176 C236 144 288 144 288 178 C288 204 260 206 260 236" />
        <path d="M260 236 L92 348 C76 360 82 378 104 378 H416 C438 378 444 360 428 348 Z" />
      </>
    ),
  },
};

type GarmentDrawingProps = {
  garment: Garment;
  /** Describes the drawing. Leave out when it only decorates nearby text. */
  label?: string;
  showMeasurements?: boolean;
  className?: string;
};

export function GarmentDrawing({
  garment,
  label,
  showMeasurements = false,
  className,
}: GarmentDrawingProps) {
  const { viewBox, outline, measurements } = drawings[garment];

  return (
    <svg
      viewBox={viewBox}
      className={className}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {outline}
      {showMeasurements ? measurements : null}
    </svg>
  );
}
