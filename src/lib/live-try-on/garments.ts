import type { Point } from "@/lib/live-try-on/pose";

type Pair<T> = { left: T; right: T };

/**
 * A garment that was photographed on a person. The joints of that person are
 * known, so the garment can move from their body to the visitor's. Positions
 * are shares of the picture, and widths and heights of the body are shoulder
 * joint distances. Left is the side on the right of the picture: the wearer's
 * own left from the front, and their right from behind.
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
  /**
   * Half widths of the body without sleeves, in rows of equal height. Top and
   * bottom are heights where 1 is at the hips.
   */
  outline: { top: number; bottom: number } & Pair<number[]>;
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
    outline: {
      top: -0.15,
      bottom: 1.11,
      left: [
        0.277, 0.44, 0.52, 0.514, 0.504, 0.496, 0.488, 0.481, 0.476, 0.471,
        0.431, 0.43, 0.407, 0.415, 0.44, 0.442, 0.418, 0.415, 0.44, 0.469,
        0.469, 0.459, 0.46, 0.462, 0.462,
      ],
      right: [
        0.292, 0.459, 0.583, 0.598, 0.594, 0.588, 0.582, 0.571, 0.558, 0.544,
        0.473, 0.448, 0.453, 0.457, 0.468, 0.48, 0.49, 0.506, 0.508, 0.515,
        0.525, 0.541, 0.551, 0.554, 0.554,
      ],
    },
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
    outline: {
      top: -0.44,
      bottom: 1.09,
      left: [
        0.209, 0.277, 0.327, 0.343, 0.368, 0.483, 0.516, 0.526, 0.476, 0.482,
        0.486, 0.491, 0.495, 0.499, 0.504, 0.508, 0.511, 0.513, 0.516, 0.518,
        0.521, 0.523, 0.526, 0.527, 0.527,
      ],
      right: [
        0.153, 0.402, 0.437, 0.421, 0.43, 0.531, 0.572, 0.582, 0.56, 0.522,
        0.517, 0.511, 0.507, 0.502, 0.496, 0.491, 0.485, 0.478, 0.471, 0.464,
        0.457, 0.45, 0.443, 0.44, 0.44,
      ],
    },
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
    outline: {
      top: -0.22,
      bottom: 1.12,
      left: [
        0.171, 0.239, 0.4, 0.541, 0.601, 0.598, 0.582, 0.568, 0.557, 0.483,
        0.458, 0.46, 0.458, 0.46, 0.459, 0.46, 0.46, 0.461, 0.46, 0.461, 0.46,
        0.46, 0.46, 0.46, 0.46,
      ],
      right: [
        0.225, 0.314, 0.494, 0.622, 0.645, 0.633, 0.622, 0.614, 0.597, 0.525,
        0.517, 0.519, 0.522, 0.523, 0.523, 0.526, 0.528, 0.53, 0.531, 0.531,
        0.534, 0.536, 0.52, 0.512, 0.512,
      ],
    },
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
    outline: {
      top: -0.2,
      bottom: 1.04,
      left: [
        0.106, 0.324, 0.47, 0.587, 0.632, 0.642, 0.619, 0.593, 0.569, 0.525,
        0.439, 0.43, 0.427, 0.423, 0.419, 0.416, 0.412, 0.409, 0.405, 0.402,
        0.398, 0.395, 0.391, 0.39, 0.39,
      ],
      right: [
        0.262, 0.358, 0.509, 0.617, 0.667, 0.692, 0.679, 0.664, 0.647, 0.571,
        0.551, 0.555, 0.561, 0.558, 0.54, 0.57, 0.571, 0.579, 0.586, 0.59,
        0.593, 0.598, 0.602, 0.602, 0.602,
      ],
    },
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
    outline: {
      top: -0.28,
      bottom: 1.55,
      left: [
        0.191, 0.251, 0.413, 0.58, 0.61, 0.596, 0.581, 0.557, 0.461, 0.459,
        0.458, 0.455, 0.453, 0.45, 0.449, 0.447, 0.444, 0.444, 0.441, 0.443,
        0.453, 0.456, 0.459, 0.464, 0.464,
      ],
      right: [
        0.067, 0.311, 0.471, 0.632, 0.638, 0.623, 0.608, 0.564, 0.504, 0.507,
        0.513, 0.516, 0.518, 0.523, 0.527, 0.53, 0.533, 0.536, 0.541, 0.55,
        0.558, 0.563, 0.56, 0.553, 0.553,
      ],
    },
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
    outline: {
      top: -0.13,
      bottom: 2.45,
      left: [
        0.1, 0.419, 0.427, 0.428, 0.417, 0.415, 0.419, 0.41, 0.43, 0.467, 0.497,
        0.514, 0.502, 0.454, 0.442, 0.468, 0.525, 0.614, 0.644, 0.69, 0.687,
        0.693, 0.72, 0.757, 0.76,
      ],
      right: [
        0.364, 0.465, 0.464, 0.461, 0.452, 0.438, 0.434, 0.463, 0.529, 0.592,
        0.639, 0.663, 0.658, 0.631, 0.626, 0.627, 0.678, 0.704, 0.716, 0.728,
        0.741, 0.746, 0.736, 0.666, 0.659,
      ],
    },
    halves: { left: [0.424, 0.436, 0.544], right: [0.442, 0.449, 0.617] },
    shoulderHeight: { left: 0.157, right: 0.184 },
    inside: 0.45,
    limbHalf: null,
  },
  trousers: {
    src: "/garments/trousers-3.webp",
    sleeves: "legs",
    shoulders: {
      left: { x: 0.6826, y: -0.4956 },
      right: { x: 0.3221, y: -0.4925 },
    },
    hips: { left: { x: 0.6081, y: 0.0664 }, right: { x: 0.4098, y: 0.0711 } },
    limbs: {
      left: [
        { x: 0.6081, y: 0.0664 },
        { x: 0.605, y: 0.5248 },
        { x: 0.5973, y: 0.8679 },
      ],
      right: [
        { x: 0.4098, y: 0.0711 },
        { x: 0.4038, y: 0.5238 },
        { x: 0.4042, y: 0.8675 },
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
    outline: {
      top: 1.07,
      bottom: 1.39,
      left: [
        0.462, 0.462, 0.464, 0.466, 0.468, 0.471, 0.474, 0.476, 0.479, 0.481,
        0.484, 0.486, 0.488, 0.489, 0.49, 0.492, 0.492, 0.468, 0.418, 0.368,
        0.317, 0.266, 0.228, 0.228, 0.228,
      ],
      right: [
        0.502, 0.504, 0.507, 0.511, 0.514, 0.517, 0.519, 0.521, 0.523, 0.525,
        0.527, 0.528, 0.529, 0.53, 0.532, 0.533, 0.532, 0.5, 0.444, 0.387,
        0.329, 0.271, 0.233, 0.233, 0.233,
      ],
    },
    halves: { left: [0.46, 0.46, 0.46], right: [0.519, 0.519, 0.519] },
    shoulderHeight: null,
    inside: 0.5,
    limbHalf: null,
  },
  wideTrousers: {
    src: "/garments/wide-trousers-2.webp",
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
    outline: {
      top: 0.68,
      bottom: 1.7,
      left: [
        0.318, 0.328, 0.346, 0.364, 0.379, 0.397, 0.408, 0.42, 0.431, 0.441,
        0.452, 0.46, 0.471, 0.481, 0.489, 0.499, 0.415, 0.225, 0.193, 0.194,
        0.197, 0.198, 0.2, 0.203, 0.189,
      ],
      right: [
        0.212, 0.529, 0.549, 0.556, 0.564, 0.57, 0.579, 0.586, 0.592, 0.6,
        0.606, 0.612, 0.617, 0.62, 0.625, 0.628, 0.631, 0.431, 0.298, 0.297,
        0.294, 0.292, 0.291, 0.288, 0.287,
      ],
    },
    halves: { left: [0.529, 0.529, 0.529], right: [0.531, 0.531, 0.531] },
    shoulderHeight: null,
    inside: 0.5,
    limbHalf: null,
  },
} satisfies Record<string, GarmentPhoto>;

export type GarmentPhotoName = keyof typeof garmentPhotos;

/** The same garments, seen from behind. */
export const garmentBacks = {
  tee: {
    src: "/garments/tee-back-1.webp",
    sleeves: "short",
    shoulders: {
      left: { x: 0.7089, y: 0.1874 },
      right: { x: 0.2908, y: 0.1874 },
    },
    hips: { left: { x: 0.6024, y: 0.8314 }, right: { x: 0.4306, y: 0.8269 } },
    limbs: {
      left: [
        { x: 0.7089, y: 0.1874 },
        { x: 0.7558, y: 0.5502 },
        { x: 0.7707, y: 0.8198 },
      ],
      right: [
        { x: 0.2908, y: 0.1874 },
        { x: 0.2565, y: 0.5629 },
        { x: 0.2593, y: 0.8313 },
      ],
    },
    limbEnd: 0.69,
    topY: null,
    seatDepth: null,
    hemY: 0.9152,
    hemDepth: 1.145,
    collarY: 0.0781,
    neck: 0.245,
    closedNeck: true,
    outline: {
      top: -0.18,
      bottom: 1.15,
      left: [
        0.248, 0.378, 0.552, 0.649, 0.681, 0.673, 0.656, 0.638, 0.619, 0.6,
        0.563, 0.485, 0.489, 0.489, 0.467, 0.466, 0.462, 0.467, 0.48, 0.497,
        0.504, 0.512, 0.529, 0.537, 0.537,
      ],
      right: [
        0.136, 0.42, 0.588, 0.664, 0.674, 0.653, 0.63, 0.61, 0.591, 0.576,
        0.559, 0.474, 0.452, 0.446, 0.435, 0.434, 0.446, 0.464, 0.478, 0.485,
        0.49, 0.501, 0.516, 0.523, 0.523,
      ],
    },
    halves: { left: [0.505, 0.442, 0.474], right: [0.509, 0.461, 0.545] },
    shoulderHeight: { left: 0.202, right: 0.224 },
    inside: 0.5,
    limbHalf: { left: 0.189, right: 0.208 },
  },
  hoodie: {
    src: "/garments/hoodie-back-1.webp",
    sleeves: "long",
    shoulders: {
      left: { x: 0.6698, y: 0.2228 },
      right: { x: 0.2843, y: 0.2228 },
    },
    hips: { left: { x: 0.6118, y: 0.8516 }, right: { x: 0.3818, y: 0.8615 } },
    limbs: {
      left: [
        { x: 0.6698, y: 0.2228 },
        { x: 0.7155, y: 0.5318 },
        { x: 0.7702, y: 0.8141 },
      ],
      right: [
        { x: 0.2843, y: 0.2228 },
        { x: 0.2613, y: 0.5618 },
        { x: 0.2562, y: 0.814 },
      ],
    },
    limbEnd: 1.05,
    topY: null,
    seatDepth: null,
    hemY: 0.9224,
    hemDepth: 1.114,
    collarY: 0.0749,
    neck: 0.2,
    closedNeck: true,
    outline: {
      top: -0.24,
      bottom: 1.12,
      left: [
        0.314, 0.382, 0.446, 0.572, 0.696, 0.743, 0.712, 0.671, 0.638, 0.619,
        0.606, 0.599, 0.573, 0.514, 0.512, 0.515, 0.522, 0.531, 0.549, 0.568,
        0.581, 0.593, 0.585, 0.58, 0.58,
      ],
      right: [
        0.281, 0.328, 0.407, 0.526, 0.624, 0.652, 0.648, 0.602, 0.579, 0.577,
        0.574, 0.566, 0.531, 0.461, 0.451, 0.441, 0.439, 0.446, 0.456, 0.476,
        0.487, 0.487, 0.466, 0.463, 0.463,
      ],
    },
    halves: { left: [0.512, 0.485, 0.531], right: [0.515, 0.469, 0.515] },
    shoulderHeight: { left: 0.24, right: 0.24 },
    inside: 0.5,
    limbHalf: { left: 0.241, right: 0.155 },
  },
  shirt: {
    src: "/garments/shirt-back-1.webp",
    sleeves: "long",
    shoulders: {
      left: { x: 0.6745, y: 0.2082 },
      right: { x: 0.3116, y: 0.2082 },
    },
    hips: { left: { x: 0.5864, y: 0.8055 }, right: { x: 0.4246, y: 0.8003 } },
    limbs: {
      left: [
        { x: 0.6745, y: 0.2082 },
        { x: 0.7364, y: 0.5373 },
        { x: 0.7392, y: 0.8141 },
      ],
      right: [
        { x: 0.3116, y: 0.2082 },
        { x: 0.2779, y: 0.537 },
        { x: 0.2734, y: 0.8107 },
      ],
    },
    limbEnd: 1.05,
    topY: null,
    seatDepth: null,
    hemY: 0.9227,
    hemDepth: 1.212,
    collarY: 0.0807,
    neck: 0.19,
    closedNeck: true,
    outline: {
      top: -0.24,
      bottom: 1.22,
      left: [
        0.158, 0.223, 0.36, 0.543, 0.682, 0.728, 0.724, 0.702, 0.658, 0.63,
        0.605, 0.531, 0.503, 0.5, 0.504, 0.509, 0.514, 0.53, 0.558, 0.581, 0.59,
        0.585, 0.577, 0.573, 0.573,
      ],
      right: [
        0.164, 0.225, 0.388, 0.589, 0.674, 0.696, 0.68, 0.651, 0.614, 0.594,
        0.58, 0.504, 0.464, 0.453, 0.455, 0.46, 0.468, 0.483, 0.498, 0.515,
        0.529, 0.529, 0.512, 0.511, 0.511,
      ],
    },
    halves: { left: [0.525, 0.485, 0.558], right: [0.519, 0.482, 0.568] },
    shoulderHeight: { left: 0.2, right: 0.211 },
    inside: 0.5,
    limbHalf: { left: 0.18, right: 0.168 },
  },
  sweater: {
    src: "/garments/sweater-back-1.webp",
    sleeves: "long",
    shoulders: {
      left: { x: 0.6853, y: 0.1912 },
      right: { x: 0.2988, y: 0.1912 },
    },
    hips: { left: { x: 0.5687, y: 0.8584 }, right: { x: 0.4292, y: 0.8488 } },
    limbs: {
      left: [
        { x: 0.6853, y: 0.1912 },
        { x: 0.7491, y: 0.5572 },
        { x: 0.7584, y: 0.8411 },
      ],
      right: [
        { x: 0.2988, y: 0.1912 },
        { x: 0.2534, y: 0.5613 },
        { x: 0.274, y: 0.8429 },
      ],
    },
    limbEnd: 1.05,
    topY: null,
    seatDepth: null,
    hemY: 0.9172,
    hemDepth: 1.106,
    collarY: 0.07,
    neck: 0.25,
    closedNeck: true,
    outline: {
      top: -0.18,
      bottom: 1.11,
      left: [
        0.246, 0.384, 0.547, 0.691, 0.75, 0.74, 0.71, 0.675, 0.64, 0.616, 0.592,
        0.519, 0.508, 0.508, 0.508, 0.508, 0.511, 0.524, 0.539, 0.556, 0.576,
        0.588, 0.594, 0.594, 0.594,
      ],
      right: [
        0.147, 0.436, 0.602, 0.699, 0.732, 0.714, 0.681, 0.652, 0.63, 0.62,
        0.602, 0.529, 0.512, 0.505, 0.496, 0.487, 0.492, 0.506, 0.521, 0.533,
        0.543, 0.549, 0.554, 0.554, 0.554,
      ],
    },
    halves: { left: [0.519, 0.496, 0.576], right: [0.543, 0.498, 0.573] },
    shoulderHeight: { left: 0.235, right: 0.267 },
    inside: 0.5,
    limbHalf: { left: 0.215, right: 0.212 },
  },
  coat: {
    src: "/garments/coat-back-1.webp",
    sleeves: "long",
    shoulders: {
      left: { x: 0.6425, y: 0.1964 },
      right: { x: 0.3098, y: 0.1964 },
    },
    hips: { left: { x: 0.5994, y: 0.7128 }, right: { x: 0.4329, y: 0.7141 } },
    limbs: {
      left: [
        { x: 0.6425, y: 0.1964 },
        { x: 0.7042, y: 0.4923 },
        { x: 0.7251, y: 0.7472 },
      ],
      right: [
        { x: 0.3098, y: 0.1964 },
        { x: 0.2749, y: 0.5109 },
        { x: 0.2831, y: 0.7552 },
      ],
    },
    limbEnd: 1.0,
    topY: null,
    seatDepth: null,
    hemY: 0.9254,
    hemDepth: 1.418,
    collarY: 0.0806,
    neck: 0.2,
    closedNeck: true,
    outline: {
      top: -0.26,
      bottom: 1.43,
      left: [
        0.05, 0.234, 0.37, 0.637, 0.724, 0.703, 0.656, 0.614, 0.601, 0.6, 0.601,
        0.587, 0.524, 0.527, 0.537, 0.557, 0.58, 0.605, 0.624, 0.643, 0.654,
        0.661, 0.652, 0.648, 0.648,
      ],
      right: [
        0.068, 0.201, 0.345, 0.56, 0.664, 0.683, 0.668, 0.639, 0.611, 0.594,
        0.58, 0.549, 0.467, 0.443, 0.442, 0.453, 0.466, 0.478, 0.485, 0.487,
        0.481, 0.486, 0.492, 0.498, 0.498,
      ],
    },
    halves: { left: [0.482, 0.446, 0.499], right: [0.557, 0.524, 0.605] },
    shoulderHeight: { left: 0.185, right: 0.176 },
    inside: 0.5,
    limbHalf: { left: 0.188, right: 0.167 },
  },
  dress: {
    src: "/garments/dress-back-1.webp",
    sleeves: "none",
    shoulders: {
      left: { x: 0.6287, y: 0.1142 },
      right: { x: 0.3762, y: 0.1142 },
    },
    hips: { left: { x: 0.5661, y: 0.4813 }, right: { x: 0.4482, y: 0.4808 } },
    limbs: null,
    limbEnd: 0,
    topY: null,
    seatDepth: null,
    hemY: 0.9242,
    hemDepth: 2.225,
    collarY: 0.0754,
    neck: 0.26,
    closedNeck: false,
    outline: {
      top: -0.14,
      bottom: 2.24,
      left: [
        0.086, 0.485, 0.49, 0.464, 0.459, 0.437, 0.4, 0.396, 0.412, 0.465, 0.5,
        0.532, 0.545, 0.557, 0.584, 0.602, 0.621, 0.638, 0.649, 0.661, 0.673,
        0.686, 0.7, 0.712, 0.712,
      ],
      right: [
        0.271, 0.475, 0.464, 0.46, 0.448, 0.428, 0.414, 0.4, 0.426, 0.468,
        0.498, 0.523, 0.542, 0.57, 0.597, 0.613, 0.627, 0.636, 0.652, 0.681,
        0.689, 0.689, 0.711, 0.731, 0.732,
      ],
    },
    halves: { left: [0.445, 0.394, 0.524], right: [0.443, 0.438, 0.552] },
    shoulderHeight: { left: 0.148, right: 0.156 },
    inside: 0.45,
    limbHalf: null,
  },
  trousers: {
    src: "/garments/trousers-back-1.webp",
    sleeves: "legs",
    shoulders: {
      left: { x: 0.6317, y: -0.2794 },
      right: { x: 0.3665, y: -0.2794 },
    },
    hips: { left: { x: 0.5663, y: 0.1545 }, right: { x: 0.4193, y: 0.1446 } },
    limbs: {
      left: [
        { x: 0.5663, y: 0.1545 },
        { x: 0.5896, y: 0.5481 },
        { x: 0.5848, y: 0.9084 },
      ],
      right: [
        { x: 0.4193, y: 0.1446 },
        { x: 0.4169, y: 0.5481 },
        { x: 0.4169, y: 0.9084 },
      ],
    },
    limbEnd: 1.0,
    topY: 0.0698,
    seatDepth: 1.32,
    hemY: 0.9142,
    hemDepth: 2.799,
    collarY: null,
    neck: 0.24,
    closedNeck: true,
    outline: {
      top: 0.82,
      bottom: 1.31,
      left: [
        0.443, 0.449, 0.458, 0.468, 0.477, 0.485, 0.492, 0.497, 0.502, 0.507,
        0.51, 0.514, 0.517, 0.52, 0.523, 0.526, 0.529, 0.532, 0.535, 0.538,
        0.54, 0.448, 0.347, 0.244, 0.191,
      ],
      right: [
        0.513, 0.518, 0.527, 0.536, 0.543, 0.549, 0.554, 0.558, 0.562, 0.565,
        0.567, 0.569, 0.57, 0.57, 0.568, 0.567, 0.565, 0.563, 0.561, 0.558,
        0.555, 0.469, 0.377, 0.285, 0.239,
      ],
    },
    halves: { left: [0.55, 0.55, 0.55], right: [0.542, 0.542, 0.542] },
    shoulderHeight: null,
    inside: 0.5,
    limbHalf: null,
  },
  wideTrousers: {
    src: "/garments/wide-trousers-back-1.webp",
    sleeves: "legs",
    shoulders: {
      left: { x: 0.6125, y: -0.1734 },
      right: { x: 0.382, y: -0.1734 },
    },
    hips: { left: { x: 0.5523, y: 0.1491 }, right: { x: 0.433, y: 0.1499 } },
    limbs: {
      left: [
        { x: 0.5523, y: 0.1491 },
        { x: 0.5753, y: 0.5286 },
        { x: 0.5753, y: 0.9015 },
      ],
      right: [
        { x: 0.433, y: 0.1499 },
        { x: 0.4176, y: 0.5286 },
        { x: 0.4176, y: 0.9015 },
      ],
    },
    limbEnd: 1.0,
    topY: 0.066,
    seatDepth: 1.47,
    hemY: 0.9231,
    hemDepth: 3.417,
    collarY: null,
    neck: 0.24,
    closedNeck: true,
    outline: {
      top: 0.75,
      bottom: 1.48,
      left: [
        0.393, 0.399, 0.409, 0.42, 0.432, 0.444, 0.459, 0.473, 0.488, 0.501,
        0.513, 0.526, 0.538, 0.547, 0.557, 0.566, 0.575, 0.584, 0.591, 0.597,
        0.602, 0.558, 0.389, 0.217, 0.215,
      ],
      right: [
        0.518, 0.525, 0.534, 0.545, 0.556, 0.568, 0.581, 0.593, 0.605, 0.615,
        0.624, 0.633, 0.641, 0.647, 0.652, 0.656, 0.658, 0.66, 0.663, 0.663,
        0.663, 0.612, 0.436, 0.26, 0.257,
      ],
    },
    halves: { left: [0.559, 0.559, 0.559], right: [0.624, 0.624, 0.624] },
    shoulderHeight: null,
    inside: 0.5,
    limbHalf: null,
  },
} satisfies Record<GarmentPhotoName, GarmentPhoto>;
