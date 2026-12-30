import { measurements } from "@/lib/fit-profile/definitions";
import type { Reason, SizingResult } from "@/lib/sizing/recommend";
import type { ComparedType } from "@/lib/sizing/rules";

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

export const namesOf = (types: ComparedType[]) =>
  list.format(types.map((type) => measurements[type].label.toLowerCase()));

const lengthNames = { inseam: "inseam", sleeve_length: "arm length" };

const unevenEnding = {
  too_tight: ", but a smaller one would be too tight elsewhere.",
  worse: ", but a smaller one suits you less overall.",
  none: ", and we know of no smaller one to compare.",
};

const noSize = {
  too_small: "Even the largest size is likely to be too tight for you.",
  too_large: "Even the smallest size is likely to be too large for you.",
  feedback:
    "Going by what you told us about the sizes you tried, none of them suits you.",
};
const noMeasuredSize = {
  too_small: "Every size that we could compare is likely to be too tight for you.",
  too_large: "Every size that we could compare is likely to be too large for you.",
  feedback: noSize.feedback,
};

const withoutData = (sizes: string[]) =>
  `There are no usable measurements for ${list.format(sizes)}.`;

type NoSize = Extract<SizingResult, { status: "no_size" }>;

export function noSizeText({ reason, unmeasured }: NoSize): string {
  if (unmeasured.length === 0) return noSize[reason];
  return `${noMeasuredSize[reason]} ${withoutData(unmeasured)}`;
}

export function reasonText(reason: Reason): string {
  switch (reason.code) {
    case "missing_yours":
      return `Add your ${namesOf(reason.types)} for a fuller comparison.`;
    case "missing_store":
      return `The source did not supply the ${namesOf(reason.types)} for every size, so we could not compare it.`;
    case "sizes_without_data":
      return withoutData(reason.sizes);
    case "rough_measurements":
      return `Measure your ${namesOf(reason.types)} again with a tape for a surer answer.`;
    case "close_call":
      return `You are between ${list.format(reason.sizes)}.`;
    case "uneven":
      return `This size is clearly loose at the ${namesOf(reason.types)}${unevenEnding[reason.smaller]}`;
    case "length_unknown":
      return `${list.format(reason.sizes)} differ only in length. Add your ${lengthNames[reason.type]} to choose between them.`;
    case "stretch_unknown":
      return "The source did not say how much the fabric stretches, so we assumed that it does not.";
    case "waist_height_unknown":
      return "Trousers can sit below your natural waist. The source does not say where these do.";
    case "you_said_it_fits":
      return `You told us that ${reason.size} fits you well.`;
    case "you_ruled_out":
      return `Your answer about ${list.format(reason.sizes)} was taken into account.`;
    case "you_said_different":
      return `You told us that ${list.format(reason.sizes)} fits differently than expected.`;
  }
}
