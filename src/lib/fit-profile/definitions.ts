export const preferredFits = {
  slim: "Slim",
  regular: "Regular",
  relaxed: "Relaxed",
  oversized: "Oversized",
} as const;

export const preferredComforts = {
  closer: "Closer to the body",
  standard: "Standard",
  looser: "Looser, with room to move",
} as const;

export const confidenceLevels = {
  high: "Measured carefully with a tape",
  medium: "Measured quickly",
  low: "A guess, or from a size label",
} as const;

/** Plausible limits in stored units. They catch typing mistakes. */
export const heightRange = { min: 100, max: 250 };
export const weightRange = { min: 30, max: 300 };

export type MeasurementDefinition = {
  label: string;
  guide: string;
  min: number;
  max: number;
};

/** Keys match the measurement_type values allowed by the database. */
export const measurements = {
  chest: {
    label: "Chest",
    guide:
      "Wrap the tape around the fullest part of your chest, level under the arms. Breathe normally.",
    min: 60,
    max: 180,
  },
  waist: {
    label: "Waist",
    guide:
      "Measure around the narrowest part of your torso, usually just above the navel. Do not pull the tape tight.",
    min: 45,
    max: 180,
  },
  hips: {
    label: "Hips",
    guide:
      "Stand with your feet together and measure around the fullest part of your hips.",
    min: 60,
    max: 190,
  },
  inseam: {
    label: "Inseam",
    guide:
      "Measure the inside of your leg from the crotch down to the ankle bone. A second person helps.",
    min: 45,
    max: 110,
  },
  shoulder_width: {
    label: "Shoulder width",
    guide:
      "Measure across your back from the edge of one shoulder bone to the other.",
    min: 28,
    max: 70,
  },
  arm_length: {
    label: "Arm length",
    guide:
      "With your arm slightly bent, measure from the shoulder bone over the elbow to the wrist.",
    min: 40,
    max: 90,
  },
  neck: {
    label: "Neck",
    guide:
      "Measure around the base of your neck and leave room for one finger under the tape.",
    min: 25,
    max: 60,
  },
  thigh: {
    label: "Thigh",
    guide: "Measure around the fullest part of one thigh, standing relaxed.",
    min: 30,
    max: 100,
  },
  calf: {
    label: "Calf",
    guide: "Measure around the widest part of one calf, standing relaxed.",
    min: 20,
    max: 70,
  },
} as const satisfies Record<string, MeasurementDefinition>;

export type MeasurementType = keyof typeof measurements;
export const measurementTypes = Object.keys(measurements) as MeasurementType[];

/** The set most clothing categories need. The rest are optional extras. */
export const coreMeasurements: readonly MeasurementType[] = [
  "chest",
  "waist",
  "hips",
  "inseam",
  "shoulder_width",
  "arm_length",
];
