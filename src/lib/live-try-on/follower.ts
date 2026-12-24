import {
  moveMask,
  readArmShifts,
  shiftArms,
  smoothShifts,
  type ArmShifts,
} from "@/lib/live-try-on/arms";
import {
  cropAround,
  steadyCrop,
  type Crop,
  type PersonMask,
} from "@/lib/live-try-on/person-mask";
import { asSeen, smoothPose, type Pose } from "@/lib/live-try-on/pose";
import {
  readSilhouette,
  smoothSilhouette,
  type Silhouette,
} from "@/lib/live-try-on/silhouette";

/** A mask that takes longer than this many milliseconds is used repeatedly. */
const SLOW_MASK = 90;
/** About 15 degrees, in either direction. */
const hasTurned = (from: Pose, to: Pose) =>
  Math.abs(Math.sin(((to.turn?.angle ?? 0) - (from.turn?.angle ?? 0)) / 2)) >
  0.13;

/**
 * Follows a person from one camera picture to the next: calms the joints,
 * brings the arms in line with the outline, and keeps an older outline in
 * place while there is no new one.
 */
export function createFollower() {
  let exact: Pose | null = null;
  let calm: Pose | null = null;
  let fromBehind = false;
  let crop: Crop | null = null;
  let silhouette: Silhouette | null = null;
  let shifts: ArmShifts | null = null;
  /** The latest outline, where the person was then, and when to look again. */
  let known: { mask: PersonMask; pose: Pose; until: number } | null = null;
  let age = 0;
  let outlines = 0;

  const seen = (pose: Pose) => {
    const view = asSeen(pose, fromBehind);
    fromBehind = view.fromBehind;
    return view;
  };

  return {
    /** The joints in a new picture, or null without a person in it. */
    see(joints: Pose | null) {
      exact = joints;
      calm = joints && smoothPose(calm, joints);
      if (!joints) known = null;
      return calm && seen(calm);
    },
    /** The outline of the person that was seen last. */
    look(
      read: (crop: Crop) => { mask: PersonMask; took: number },
      {
        now,
        every,
        withLegs,
        size,
      }: {
        now: number;
        /** For how many pictures an outline may be used. */
        every: number;
        withLegs: boolean;
        size: { width: number; height: number };
      },
    ) {
      if (!exact || !calm) return null;
      age += 1;
      // A slow device gets breaks between two outlines, or the page freezes.
      const isOld = !known || age >= every || hasTurned(known.pose, exact);
      if (!known || (isOld && now >= known.until)) {
        age = 0;
        crop = steadyCrop(crop, cropAround(calm, size, withLegs));
        const { mask, took } = read(crop);
        known = {
          mask,
          pose: exact,
          until: took > SLOW_MASK ? now + took * 2.5 : 0,
        };
        shifts = smoothShifts(shifts, readArmShifts(mask, calm));
        silhouette = smoothSilhouette(
          silhouette,
          readSilhouette(mask, seen(shiftArms(calm, shifts)).pose),
          // The first ones settle quickly, and later ones change little.
          Math.max(1 / (outlines + 2), 0.1),
        );
        outlines += 1;
      }
      const view = seen(shifts ? shiftArms(calm, shifts) : calm);
      return {
        ...view,
        silhouette,
        mask:
          known.pose === exact
            ? known.mask
            : moveMask(known.mask, known.pose, exact),
      };
    },
    /** Forgets positions, for a picture of another size. */
    reset() {
      exact = null;
      calm = null;
      crop = null;
      known = null;
      shifts = null;
      outlines = 0;
    },
  };
}
