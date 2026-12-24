import type { Point } from "@/lib/live-try-on/pose";

type Pair<T> = { left: T; right: T };

/**
 * A garment that was photographed on a person. The joints of that person are
 * known, so the garment can move from their body to the visitor's. Positions
 * are shares of the picture, and widths and heights of the body are shoulder
 * joint distances. Left is the wearer's own left.
 */
export type GarmentPhoto = {
  src: string;
  /** What moves with the arms or the legs. */
  sleeves: "none" | "short" | "long" | "legs";
  shoulders: Pair<Point>;
  hips: Pair<Point>;
  /** Shoulder, elbow and wrist, or hip, knee and ankle. */
  limbs: Pair<[Point, Point, Point]> | null;
  /** Where a sleeve ends on its bone: upper arm when short, else the lower. */
  limbEnd: number;
  /** Where trousers begin, under the hem of a top. */
  topY: number | null;
  /** Where the legs of trousers part, when 1 is at the hips. */
  seatDepth: number | null;
  hemY: number;
  /** The hem again, where 1 is at the hips. */
  hemDepth: number;
  /** Lowest point of the neck opening, and half its width. */
  collarY: number | null;
  neck: number;
  /** False when clothes underneath show at the neck, as with a coat. */
  closedNeck: boolean;
  /** Half widths at chest, waist and hips. */
  halves: Pair<[number, number, number]>;
  /** Height of the shoulders above their joints, see Silhouette. */
  shoulderHeight: Pair<number> | null;
  /** Brightness of the inside behind the neck, where 1 is the outside. */
  inside: number;
  /** From the middle of the upper arm to the outer edge of the sleeve. */
  limbHalf: Pair<number> | null;
};

export const garmentPhotos = {
  tee: {
    src: "/garments/tee-4.webp",
    sleeves: "short",
    shoulders: {
      left: { x: 0.7269, y: 0.1712 },
      right: { x: 0.2677, y: 0.1759 },
    },
    hips: { left: { x: 0.627, y: 0.8611 }, right: { x: 0.3746, y: 0.8634 } },
    limbs: {
      left: [
        { x: 0.7269, y: 0.1712 },
        { x: 0.7737, y: 0.5321 },
        { x: 0.7848, y: 0.878 },
      ],
      right: [
        { x: 0.2677, y: 0.1759 },
        { x: 0.2187, y: 0.5376 },
        { x: 0.2127, y: 0.8913 },
      ],
    },
    limbEnd: 0.66,
    topY: null,
    seatDepth: null,
    hemY: 0.9303,
    hemDepth: 1.108,
    collarY: 0.1569,
    neck: 0.245,
    closedNeck: true,
    halves: { left: [0.41, 0.449, 0.466], right: [0.483, 0.477, 0.543] },
    shoulderHeight: { left: 0.184, right: 0.182 },
    inside: 0.5,
    limbHalf: { left: 0.195, right: 0.184 },
  },
  hoodie: {
    src: "/garments/hoodie-5.webp",
    sleeves: "long",
    shoulders: {
      left: { x: 0.7222, y: 0.3322 },
      right: { x: 0.3017, y: 0.3109 },
    },
    hips: { left: { x: 0.6054, y: 0.9069 }, right: { x: 0.3779, y: 0.8903 } },
    limbs: {
      left: [
        { x: 0.7222, y: 0.3322 },
        { x: 0.7497, y: 0.6691 },
        { x: 0.731, y: 0.9453 },
      ],
      right: [
        { x: 0.3017, y: 0.3109 },
        { x: 0.2298, y: 0.6308 },
        { x: 0.234, y: 0.9018 },
      ],
    },
    limbEnd: 1.02,
    topY: null,
    seatDepth: null,
    hemY: 0.9294,
    hemDepth: 1.063,
    collarY: 0.2695,
    neck: 0.2,
    closedNeck: false,
    halves: { left: [0.485, 0.5, 0.505], right: [0.515, 0.492, 0.459] },
    shoulderHeight: { left: 0.24, right: 0.24 },
    inside: 0.2,
    limbHalf: { left: 0.157, right: 0.164 },
  },
  shirt: {
    src: "/garments/shirt-1.webp",
    sleeves: "long",
    shoulders: {
      left: { x: 0.6927, y: 0.2529 },
      right: { x: 0.2988, y: 0.2577 },
    },
    hips: { left: { x: 0.5918, y: 0.8609 }, right: { x: 0.3756, y: 0.8572 } },
    limbs: {
      left: [
        { x: 0.6927, y: 0.2529 },
        { x: 0.7325, y: 0.6016 },
        { x: 0.7382, y: 0.8832 },
      ],
      right: [
        { x: 0.2988, y: 0.2577 },
        { x: 0.2473, y: 0.5847 },
        { x: 0.26, y: 0.863 },
      ],
    },
    limbEnd: 1.0,
    topY: null,
    seatDepth: null,
    hemY: 0.9188,
    hemDepth: 1.121,
    collarY: 0.1904,
    neck: 0.186,
    closedNeck: false,
    halves: { left: [0.471, 0.49, 0.509], right: [0.503, 0.497, 0.468] },
    shoulderHeight: { left: 0.189, right: 0.23 },
    inside: 0.5,
    limbHalf: { left: 0.15, right: 0.159 },
  },
  sweater: {
    src: "/garments/sweater-1.webp",
    sleeves: "long",
    shoulders: {
      left: { x: 0.7356, y: 0.2335 },
      right: { x: 0.2877, y: 0.2549 },
    },
    hips: { left: { x: 0.6192, y: 0.8943 }, right: { x: 0.3777, y: 0.8883 } },
    limbs: {
      left: [
        { x: 0.7356, y: 0.2335 },
        { x: 0.7825, y: 0.6146 },
        { x: 0.7587, y: 0.937 },
      ],
      right: [
        { x: 0.2877, y: 0.2549 },
        { x: 0.228, y: 0.6299 },
        { x: 0.2342, y: 0.9397 },
      ],
    },
    limbEnd: 1.05,
    topY: null,
    seatDepth: null,
    hemY: 0.9073,
    hemDepth: 1.037,
    collarY: 0.1559,
    neck: 0.2,
    closedNeck: true,
    halves: { left: [0.463, 0.473, 0.434], right: [0.522, 0.503, 0.49] },
    shoulderHeight: { left: 0.192, right: 0.209 },
    inside: 0.45,
    limbHalf: { left: 0.162, right: 0.195 },
  },
  coat: {
    src: "/garments/coat-1.webp",
    sleeves: "long",
    shoulders: { left: { x: 0.6657, y: 0.198 }, right: { x: 0.33, y: 0.207 } },
    hips: { left: { x: 0.5998, y: 0.6796 }, right: { x: 0.4222, y: 0.6741 } },
    limbs: {
      left: [
        { x: 0.6657, y: 0.198 },
        { x: 0.701, y: 0.4738 },
        { x: 0.6916, y: 0.7167 },
      ],
      right: [
        { x: 0.33, y: 0.207 },
        { x: 0.2956, y: 0.4913 },
        { x: 0.2996, y: 0.7328 },
      ],
    },
    limbEnd: 1.0,
    topY: null,
    seatDepth: null,
    hemY: 0.9302,
    hemDepth: 1.546,
    collarY: 0.299,
    neck: 0.18,
    closedNeck: false,
    halves: { left: [0.46, 0.449, 0.441], right: [0.504, 0.521, 0.537] },
    shoulderHeight: { left: 0.211, right: 0.245 },
    inside: 0.35,
    limbHalf: { left: 0.142, right: 0.164 },
  },
  dress: {
    src: "/garments/dress-1.webp",
    sleeves: "none",
    shoulders: {
      left: { x: 0.6035, y: 0.1258 },
      right: { x: 0.3847, y: 0.1268 },
    },
    hips: { left: { x: 0.5488, y: 0.4598 }, right: { x: 0.4249, y: 0.4537 } },
    limbs: null,
    limbEnd: 0,
    topY: null,
    seatDepth: null,
    hemY: 0.929,
    hemDepth: 2.448,
    collarY: 0.0987,
    neck: 0.24,
    closedNeck: false,
    halves: { left: [0.424, 0.436, 0.544], right: [0.442, 0.449, 0.617] },
    shoulderHeight: { left: 0.157, right: 0.184 },
    inside: 0.45,
    limbHalf: null,
  },
  trousers: {
    src: "/garments/trousers-2.webp",
    sleeves: "legs",
    shoulders: {
      left: { x: 0.6793, y: -0.4956 },
      right: { x: 0.3188, y: -0.4925 },
    },
    hips: { left: { x: 0.6047, y: 0.0664 }, right: { x: 0.4064, y: 0.0711 } },
    limbs: {
      left: [
        { x: 0.6047, y: 0.0664 },
        { x: 0.6017, y: 0.5248 },
        { x: 0.594, y: 0.8679 },
      ],
      right: [
        { x: 0.4064, y: 0.0711 },
        { x: 0.4004, y: 0.5238 },
        { x: 0.4009, y: 0.8675 },
      ],
    },
    limbEnd: 1.0,
    topY: 0.1011,
    seatDepth: 1.4,
    hemY: 0.8772,
    hemDepth: 2.455,
    collarY: null,
    neck: 0.24,
    closedNeck: true,
    halves: { left: [0.46, 0.46, 0.46], right: [0.491, 0.491, 0.491] },
    shoulderHeight: null,
    inside: 0.5,
    limbHalf: null,
  },
  wideTrousers: {
    src: "/garments/wide-trousers-1.webp",
    sleeves: "legs",
    shoulders: {
      left: { x: 0.6788, y: -0.1832 },
      right: { x: 0.4208, y: -0.1909 },
    },
    hips: { left: { x: 0.5867, y: 0.207 }, right: { x: 0.452, y: 0.198 } },
    limbs: {
      left: [
        { x: 0.5867, y: 0.207 },
        { x: 0.5979, y: 0.5433 },
        { x: 0.6021, y: 0.8889 },
      ],
      right: [
        { x: 0.452, y: 0.198 },
        { x: 0.4307, y: 0.5354 },
        { x: 0.3899, y: 0.8929 },
      ],
    },
    limbEnd: 1.0,
    topY: 0.0775,
    seatDepth: 1.63,
    hemY: 0.9048,
    hemDepth: 2.815,
    collarY: null,
    neck: 0.24,
    closedNeck: true,
    halves: { left: [0.514, 0.514, 0.514], right: [0.586, 0.586, 0.586] },
    shoulderHeight: null,
    inside: 0.5,
    limbHalf: null,
  },
} satisfies Record<string, GarmentPhoto>;

export type GarmentPhotoName = keyof typeof garmentPhotos;
