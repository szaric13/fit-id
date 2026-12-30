import { compareSizes } from "@/lib/catalog/size-order";
import type {
  Category,
  cuts,
  GarmentMeasurement,
  stretchLevels,
} from "@/lib/catalog/definitions";
import type {
  confidenceLevels,
  MeasurementType,
  preferredComforts,
  preferredFits,
} from "@/lib/fit-profile/definitions";
import {
  comfortShift,
  fitLevels,
  sizingRules,
  stretchAllowance,
  type CategoryRules,
  type ComparedType,
  type MeasurementRule,
} from "@/lib/sizing/rules";

export type Confidence = keyof typeof confidenceLevels;
export type FitOutcome =
  | "as_expected"
  | "too_small"
  | "too_large"
  | "different";

export type BodyMeasurement = {
  value: number;
  confidence: Confidence;
  source: "manual" | "estimated";
};

export type SizeOption = {
  label: string;
  measurements: Partial<Record<GarmentMeasurement, number>>;
};

/** All measurements in centimetres. */
export type SizingInput = {
  category: Category;
  cut: keyof typeof cuts | null;
  stretch: keyof typeof stretchLevels | null;
  sizes: SizeOption[];
  body: Partial<Record<MeasurementType, BodyMeasurement>>;
  preferredFit: keyof typeof preferredFits | null;
  preferredComfort: keyof typeof preferredComforts | null;
  /** What this visitor said about sizes of this same product. */
  feedback: Record<string, FitOutcome>;
};

export type Comparison = {
  type: ComparedType;
  body: number;
  garment: number;
  /** Garment minus body. Negative when the fabric has to stretch. */
  ease: number;
  verdict: "closer" | "intended" | "looser";
};

export type LengthNote = {
  type: "sleeve_length" | "inseam";
  /** Garment minus body, never within the usual range. */
  difference: number;
};

/** Why the suggestion is less certain, or what else shaped it. */
export type Reason =
  | { code: "missing_yours"; types: ComparedType[] }
  | { code: "missing_store"; types: ComparedType[] }
  | { code: "sizes_without_data"; sizes: string[] }
  | { code: "rough_measurements"; types: ComparedType[] }
  | { code: "close_call"; sizes: string[] }
  | {
      code: "uneven";
      types: ComparedType[];
      /** What is wrong with the next smaller size, if one was compared. */
      smaller: "too_tight" | "worse" | "none";
    }
  | { code: "length_unknown"; type: LengthNote["type"]; sizes: string[] }
  | { code: "stretch_unknown" }
  | { code: "waist_height_unknown" }
  | { code: "you_said_it_fits"; size: string }
  | { code: "you_ruled_out"; sizes: string[] }
  | { code: "you_said_different"; sizes: string[] };

export type SizingResult =
  | { status: "unsupported" }
  | { status: "no_garment_data" }
  | { status: "needs_measurements"; missing: ComparedType[] }
  | {
      status: "no_size";
      reason: "too_small" | "too_large" | "feedback";
      /** Sizes that could not be judged, so one of them may still fit. */
      unmeasured: string[];
    }
  | {
      status: "recommended";
      size: string;
      alternative: { size: string; direction: "closer" | "looser" } | null;
      confidence: Confidence;
      reasons: Reason[];
      comparisons: Comparison[];
      lengthNotes: LengthNote[];
    };

/** Sizes closer than this many centimetres apart in score are a close call. */
const CLOSE_CALL = 1;
/** Being too close is felt more than being equally too loose. */
const CLOSER_PENALTY = 1.5;

const round = (value: number) => Math.round(value * 100) / 100;

/** The garment's cut and the visitor's preference count equally. */
function intendedLevel({ cut, preferredFit, preferredComfort }: SizingInput) {
  const known = [cut, preferredFit].flatMap((fit) =>
    fit ? [fitLevels[fit]] : [],
  );
  const level =
    known.length > 0
      ? known.reduce((sum, value) => sum + value, 0) / known.length
      : fitLevels.regular;
  const shift = preferredComfort ? comfortShift[preferredComfort] : 0;
  return Math.min(Math.max(level + shift, 0), 3);
}

/** Reads an ease list between its steps, so level 0.5 is halfway. */
function easeAt(ease: MeasurementRule["ease"], level: number) {
  const lower = Math.floor(level);
  const upper = Math.ceil(level);
  return ease[lower] + (ease[upper] - ease[lower]) * (level - lower);
}

type Scored = {
  label: string;
  primary: number;
  tooTight: boolean;
  /** Types that are clearly too large in this size. */
  excessive: ComparedType[];
  penalty: number;
  comparisons: Comparison[];
  /** Garment minus body, for each length that both sides know. */
  lengths: LengthNote[];
};

function scoreSize(
  size: SizeOption,
  types: ComparedType[],
  rules: CategoryRules,
  input: SizingInput,
): Scored {
  const level = intendedLevel(input);
  const stretch = stretchAllowance[input.stretch ?? "none"];
  const excessive: ComparedType[] = [];
  let tooTight = false;
  let penalty = 0;
  let weights = 0;

  const comparisons = types.map((type): Comparison => {
    const rule = rules.compare[type]!;
    const body = input.body[type]!.value;
    const garment = size.measurements[type]!;
    const ease = round(garment - body);
    // Fabric stretches around the body, not across the shoulders.
    const give = type === "shoulder_width" ? 0 : body * stretch;
    const difference = round(ease - easeAt(rule.ease, level));

    if (ease < round(rule.minimum - give)) tooTight = true;
    if (difference > rule.excess) excessive.push(type);
    penalty +=
      rule.weight *
      Math.abs(difference) *
      (difference < 0 ? CLOSER_PENALTY : 1);
    weights += rule.weight;

    const verdict =
      Math.abs(difference) <= rule.tolerance
        ? "intended"
        : difference < 0
          ? "closer"
          : "looser";
    return { type, body, garment, ease, verdict };
  });

  return {
    label: size.label,
    primary: size.measurements[rules.primary]!,
    tooTight,
    excessive,
    penalty: round(penalty / weights),
    comparisons,
    lengths: compareLengths(size, rules, input.body),
  };
}

function compareLengths(
  { measurements: garment }: SizeOption,
  rules: CategoryRules,
  body: SizingInput["body"],
): LengthNote[] {
  const lengths: LengthNote[] = [];
  const { sleeve_length: sleeve, shoulder_width: shoulders } = garment;
  if (
    rules.checkSleeves &&
    sleeve !== undefined &&
    shoulders !== undefined &&
    body.arm_length &&
    body.shoulder_width
  ) {
    // A wide shoulder drops down the arm and makes the sleeve reach further.
    const drop = Math.max(0, (shoulders - body.shoulder_width.value) / 2);
    const difference = round(sleeve + drop - body.arm_length.value);
    lengths.push({ type: "sleeve_length", difference });
  }
  if (rules.checkInseam && garment.inseam !== undefined && body.inseam) {
    const difference = round(garment.inseam - body.inseam.value);
    lengths.push({ type: "inseam", difference });
  }
  return lengths;
}

const usualLengths = {
  sleeve_length: { min: -3, max: 5 },
  inseam: { min: -4, max: 8 },
};

/** The lengths worth pointing out. They do not lower the confidence. */
const unusual = (lengths: LengthNote[]) =>
  lengths.filter(
    ({ type, difference }) =>
      difference < usualLengths[type].min ||
      difference > usualLengths[type].max,
  );

const lengthGap = ({ lengths }: Scored) =>
  lengths.length > 0
    ? lengths.reduce((sum, { difference }) => sum + Math.abs(difference), 0)
    : Number.MAX_VALUE;

/**
 * Lowest penalty first. An exact tie goes to the looser size, and between
 * sizes of the same width, such as 32/30 and 32/34, to the better length.
 */
const byFit = (a: Scored, b: Scored) =>
  a.penalty - b.penalty ||
  b.primary - a.primary ||
  lengthGap(a) - lengthGap(b) ||
  compareSizes(a.label, b.label);

/** The body length that would decide between sizes of the same width. */
function undecidedLength(
  best: Scored,
  wearable: Scored[],
  sizes: SizeOption[],
  rules: CategoryRules,
  body: SizingInput["body"],
): Reason | null {
  const type = rules.checkInseam
    ? "inseam"
    : rules.checkSleeves
      ? "sleeve_length"
      : null;
  if (!type || body[type === "inseam" ? "inseam" : "arm_length"]) return null;

  const widths = Object.keys(rules.compare) as ComparedType[];
  const { measurements: chosen } = sizes.find(
    ({ label }) => label === best.label,
  )!;
  const sameWidth = sizes.filter(
    ({ label, measurements }) =>
      wearable.some((size) => size.label === label) &&
      widths.every((width) => measurements[width] === chosen[width]),
  );
  const lengths = sameWidth.map(({ measurements }) => measurements[type]);
  // Without a known length for each of them, measuring would not help. How far
  // a sleeve reaches also depends on the shoulders.
  if (lengths.includes(undefined) || new Set(lengths).size < 2) return null;
  if (type === "sleeve_length" && chosen.shoulder_width === undefined) {
    return null;
  }
  return {
    code: "length_unknown",
    type,
    sizes: sameWidth.map(({ label }) => label).sort(compareSizes),
  };
}

/**
 * Suggests a size by comparing garment and body measurements. The same input
 * always gives the same result, and a missing value is reported, not guessed.
 */
export function recommendSize(input: SizingInput): SizingResult {
  const rules = sizingRules[input.category];
  if (!rules) return { status: "unsupported" };
  const { primary, compare } = rules;
  const { body, feedback } = input;

  const measured = input.sizes.filter(
    ({ measurements }) => measurements[primary] !== undefined,
  );
  // Without a comparison, the visitor's own word is all there is.
  const byOwnWord = (sizes: SizeOption[]): SizingResult | null => {
    const size = sizes
      .filter(({ label }) => feedback[label] === "as_expected")
      .sort((a, b) => compareSizes(a.label, b.label))[0];
    if (!size) return null;
    return {
      status: "recommended",
      size: size.label,
      alternative: null,
      confidence: "high",
      reasons: [{ code: "you_said_it_fits", size: size.label }],
      comparisons: [],
      lengthNotes: unusual(compareLengths(size, rules, body)),
    };
  };
  if (measured.length === 0) {
    return byOwnWord(input.sizes) ?? { status: "no_garment_data" };
  }

  const known = Object.keys(compare) as ComparedType[];
  const expected = known.filter((type) => !compare[type]!.optional);
  // Sizes are only comparable on measurements that every one of them has.
  const inEverySize = (type: ComparedType) =>
    measured.every(({ measurements }) => measurements[type] !== undefined);
  // Asking for a measurement that cannot be compared would not help.
  const missingYours = expected.filter(
    (type) => !body[type] && inEverySize(type),
  );
  if (!body[primary]) {
    return (
      byOwnWord(input.sizes) ?? {
        status: "needs_measurements",
        missing: missingYours,
      }
    );
  }

  const types = known.filter((type) => body[type] && inEverySize(type));
  const scored = measured.map((size) => scoreSize(size, types, rules, input));

  const withoutData = input.sizes.filter((size) => !measured.includes(size));
  const unmeasured = withoutData.map(({ label }) => label);

  // The visitor's own experience with this product outranks the rules.
  const said = (outcome: FitOutcome) =>
    scored.filter(({ label }) => feedback[label] === outcome);
  const largestTooSmall = Math.max(
    ...said("too_small").map((size) => size.primary),
  );
  const smallestTooLarge = Math.min(
    ...said("too_large").map((size) => size.primary),
  );
  const possible = scored.filter(
    (size) => size.primary > largestTooSmall && size.primary < smallestTooLarge,
  );
  const confirmed = possible
    .filter(({ label }) => feedback[label] === "as_expected")
    .sort(byFit)[0];
  const confirmedWithoutData = confirmed ? null : byOwnWord(withoutData);
  if (confirmedWithoutData) return confirmedWithoutData;
  if (possible.length === 0) {
    return { status: "no_size", reason: "feedback", unmeasured };
  }

  const wearable = possible.filter((size) => !size.tooTight).sort(byFit);
  const best = confirmed ?? wearable[0];
  if (!best) {
    // Larger sizes may exist that the visitor already found too large.
    const reason = said("too_large").length > 0 ? "feedback" : "too_small";
    return { status: "no_size", reason, unmeasured };
  }

  const nextSmaller = scored
    .filter((size) => size.primary < best.primary)
    .sort((a, b) => b.primary - a.primary)[0];
  if (!confirmed && !nextSmaller && best.excessive.includes(primary)) {
    return { status: "no_size", reason: "too_large", unmeasured };
  }

  const other = wearable.find(
    (size) =>
      size.primary !== best.primary && !size.excessive.includes(primary),
  );

  const reasons: Reason[] = [];
  let confidence: Confidence = "high";
  const limitTo = (limit: "medium" | "low", reason?: Reason) => {
    if (confidence !== "low") confidence = limit;
    if (reason) reasons.push(reason);
  };

  if (confirmed) {
    reasons.push({ code: "you_said_it_fits", size: best.label });
  } else {
    const missingStore = expected.filter((type) => !inEverySize(type));
    const compared = expected.filter((type) => types.includes(type));
    if (missingYours.length > 0) {
      limitTo("medium", { code: "missing_yours", types: missingYours });
    }
    if (missingStore.length > 0) {
      limitTo("medium", { code: "missing_store", types: missingStore });
    }
    if (compared.length < expected.length / 2) limitTo("low");

    const rough = types.filter(
      (type) =>
        body[type]!.confidence !== "high" || body[type]!.source === "estimated",
    );
    if (rough.length > 0) {
      const guessed = body[primary].confidence === "low";
      limitTo(guessed ? "low" : "medium", {
        code: "rough_measurements",
        types: rough,
      });
    }
    if (other && other.penalty - best.penalty < CLOSE_CALL) {
      limitTo("medium", {
        code: "close_call",
        sizes: [best.label, other.label],
      });
    }
    if (best.excessive.length > 0) {
      limitTo("medium", {
        code: "uneven",
        types: best.excessive,
        smaller: !nextSmaller
          ? "none"
          : nextSmaller.tooTight || !possible.includes(nextSmaller)
            ? "too_tight"
            : "worse",
      });
    }
    const lengthUnknown = undecidedLength(
      best,
      wearable,
      measured,
      rules,
      body,
    );
    if (lengthUnknown) limitTo("medium", lengthUnknown);
    if (input.stretch === null) limitTo("medium", { code: "stretch_unknown" });
    if (rules.waistHeightUnknown) {
      limitTo("medium", { code: "waist_height_unknown" });
    }
    if (unmeasured.length > 0) {
      limitTo("medium", { code: "sizes_without_data", sizes: unmeasured });
    }
    const ruledOut = [...said("too_small"), ...said("too_large")];
    if (ruledOut.length > 0) {
      reasons.push({
        code: "you_ruled_out",
        sizes: ruledOut.map(({ label }) => label),
      });
    }
    const different = said("different");
    if (different.length > 0) {
      limitTo("medium", {
        code: "you_said_different",
        sizes: different.map(({ label }) => label),
      });
    }
  }

  return {
    status: "recommended",
    size: best.label,
    alternative: other
      ? {
          size: other.label,
          direction: other.primary > best.primary ? "looser" : "closer",
        }
      : null,
    confidence,
    reasons,
    comparisons: best.comparisons,
    lengthNotes: unusual(best.lengths),
  };
}
