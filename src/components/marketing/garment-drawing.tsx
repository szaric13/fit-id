import type { ReactNode } from "react";

export type Garment = "coat" | "shirt" | "trousers" | "shoes";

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
