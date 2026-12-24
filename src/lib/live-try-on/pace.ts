/**
 * How much work goes into one picture, from the best look to the fastest.
 * `side` is the longest side in pixels, and the mask of the person is made for
 * every picture, for every second one, and so on.
 */
export const levels = [
  { side: 960, maskEvery: 1 },
  { side: 960, maskEvery: 2 },
  { side: 720, maskEvery: 2 },
  { side: 540, maskEvery: 3 },
] as const;

/** A camera makes 30 pictures per second, which leaves 33 ms for each. */
const TOO_LONG = 28;
/** The first pictures after a change also prepare things. */
const WARM_UP = 5;
const SAMPLES = 15;

/**
 * Makes the mirror lighter on devices that cannot follow the camera. It never
 * goes back, because a picture that keeps changing its sharpness is worse.
 */
export function createPace() {
  let level = 0;
  let times: number[] = [];
  let average = 0;
  return {
    get now() {
      return levels[level];
    },
    /** Average milliseconds for one picture, for the speed display. */
    get average() {
      return average;
    },
    /** Tells how long a picture took. True when the level has changed. */
    note(milliseconds: number) {
      average = average
        ? average + (milliseconds - average) * 0.1
        : milliseconds;
      times.push(milliseconds);
      if (times.length < WARM_UP + SAMPLES) return false;
      const sorted = times.slice(WARM_UP).sort((a, b) => a - b);
      times = times.slice(-WARM_UP);
      // The middle one, so that a single hiccup changes nothing.
      const isSlow = sorted[Math.floor(sorted.length / 2)] > TOO_LONG;
      if (!isSlow || level === levels.length - 1) return false;
      level += 1;
      times = [];
      return true;
    },
  };
}
