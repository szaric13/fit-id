/** Flat technical drawing of a coat showing where a garment is measured. */
export function GarmentDrawing({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 520 560"
      className={className}
      role="img"
      aria-label="Technical drawing of a coat with shoulder, chest and sleeve measurement lines"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g>
        {/* Sleeves */}
        <path d="M168 104 C140 116 128 140 120 176 L74 404 L118 414 L166 232" />
        <path d="M352 104 C380 116 392 140 400 176 L446 404 L402 414 L354 232" />
        <path d="M78 386 L122 396 M442 386 L398 396" opacity=".5" />
        {/* Body */}
        <path d="M218 78 L168 104 C172 150 170 192 166 232 L156 520 L262 526 L364 520 L354 232 C350 192 348 150 352 104 L302 78" />
        {/* Collar and lapels */}
        <path d="M218 78 C236 64 284 64 302 78 L262 226 Z" />
        <path d="M218 78 L196 132 L216 142 L208 156 L262 226 M302 78 L324 132 L304 142 L312 156 L262 226" />
        {/* Front edge, buttons and pockets */}
        <path d="M262 226 L262 526" />
        <circle cx="274" cy="262" r="4" />
        <circle cx="274" cy="318" r="4" />
        <circle cx="274" cy="374" r="4" />
        <path d="M182 352 L230 346 L231 360 L183 366 Z M338 352 L294 346 L293 360 L337 366 Z" />
      </g>
      <g strokeWidth="1" strokeDasharray="4 4">
        <path d="M168 40 L352 40 M168 32 V96 M352 32 V96" />
        <path d="M168 206 L352 206" />
        <path d="M420 108 L476 396 M362 104 L428 104 M452 402 L484 394" />
      </g>
      <g
        fill="currentColor"
        stroke="none"
        fontSize="15"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        <text x="260" y="28" textAnchor="middle">
          Shoulder
        </text>
        <text x="180" y="198">
          Chest
        </text>
        <text x="462" y="250">
          Sleeve
        </text>
      </g>
    </svg>
  );
}
