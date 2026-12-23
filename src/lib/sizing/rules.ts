import type { Category } from "@/lib/catalog/definitions";

/**
 * Smart Size rules, version 2. Every number here is a starting estimate by
 * FIT ID and has not been validated on real purchases. docs/SMART_SIZE.md
 * explains them. Raise the version whenever a change can alter a result.
 */
export const RULES_VERSION = 2;

/** Measurements that exist under the same name on the body and the garment. */
export type ComparedType =
  | "chest"
  | "waist"
  | "hips"
  | "thigh"
  | "neck"
  | "shoulder_width";

/** How loose a garment is meant to be, as positions in the `ease` lists. */
export const fitLevels = { slim: 0, regular: 1, relaxed: 2, oversized: 3 };
export const comfortShift = { closer: -0.5, standard: 0, looser: 0.5 };

/** Share of the body measurement that the fabric can stretch by. */
export const stretchAllowance = { none: 0, low: 0.02, medium: 0.05, high: 0.1 };

/** All values in centimetres. Ease is the garment minus the body. */
export type MeasurementRule = {
  /** Intended ease for slim, regular, relaxed and oversized. */
  ease: readonly [number, number, number, number];
  /** Below this ease a garment without stretch is too tight. */
  minimum: number;
  /** Differences from the intended ease up to this one are not worth noting. */
  tolerance: number;
  /** Further above the intended ease than this is clearly too large. */
  excess: number;
  weight: number;
  /** Used when known, but not reported as missing. */
  optional?: true;
};

export type CategoryRules = {
  /** Without this measurement there is no suggestion. */
  primary: ComparedType;
  compare: Partial<Record<ComparedType, MeasurementRule>>;
  checkSleeves?: true;
  checkInseam?: true;
  /** The waistband may sit below the waist that the visitor measured. */
  waistHeightUnknown?: true;
};

const shoulders: MeasurementRule = {
  ease: [0, 1, 4, 8],
  minimum: -2,
  tolerance: 2,
  excess: 6,
  weight: 1,
};

/** `null` means that Smart Size does not cover the category. */
export const sizingRules: Record<Category, CategoryRules | null> = {
  outerwear: {
    primary: "chest",
    compare: {
      chest: {
        ease: [12, 16, 22, 30],
        minimum: 8,
        tolerance: 3,
        excess: 12,
        weight: 2,
      },
      shoulder_width: shoulders,
    },
    checkSleeves: true,
  },
  knitwear: {
    primary: "chest",
    compare: {
      chest: {
        ease: [2, 8, 14, 24],
        minimum: 0,
        tolerance: 3,
        excess: 12,
        weight: 2,
      },
      shoulder_width: shoulders,
    },
    checkSleeves: true,
  },
  shirts: {
    primary: "chest",
    compare: {
      chest: {
        ease: [8, 12, 18, 26],
        minimum: 4,
        tolerance: 3,
        excess: 12,
        weight: 2,
      },
      shoulder_width: shoulders,
      neck: {
        ease: [2, 2, 3, 4],
        minimum: 0.5,
        tolerance: 1,
        excess: 4,
        weight: 1,
        optional: true,
      },
    },
    checkSleeves: true,
  },
  tshirts: {
    primary: "chest",
    compare: {
      chest: {
        ease: [0, 8, 14, 22],
        minimum: 0,
        tolerance: 3,
        excess: 12,
        weight: 2,
      },
      shoulder_width: shoulders,
    },
  },
  dresses: {
    primary: "chest",
    compare: {
      chest: {
        ease: [4, 8, 14, 22],
        minimum: 2,
        tolerance: 3,
        excess: 12,
        weight: 2,
      },
      waist: {
        ease: [4, 8, 16, 26],
        minimum: 1,
        tolerance: 3,
        excess: 14,
        weight: 1,
      },
      hips: {
        ease: [4, 8, 14, 24],
        minimum: 2,
        tolerance: 3,
        excess: 14,
        weight: 1,
      },
    },
  },
  trousers: {
    primary: "waist",
    compare: {
      waist: {
        ease: [0, 1, 2, 4],
        minimum: -1,
        tolerance: 2,
        excess: 6,
        // A loose waist slides down, so it matters more than roomy hips.
        weight: 3,
      },
      hips: {
        ease: [2, 5, 10, 16],
        minimum: 1,
        tolerance: 3,
        excess: 12,
        weight: 1,
      },
      thigh: {
        ease: [2, 5, 10, 16],
        minimum: 1,
        tolerance: 3,
        excess: 12,
        weight: 1,
      },
    },
    checkInseam: true,
    waistHeightUnknown: true,
  },
  shoes: null,
};
