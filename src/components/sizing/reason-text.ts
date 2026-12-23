import { measurements } from "@/lib/fit-profile/definitions";
import type { Reason } from "@/lib/sizing/recommend";
import type { ComparedType } from "@/lib/sizing/rules";

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

export const namesOf = (types: ComparedType[]) =>
  list.format(types.map((type) => measurements[type].label.toLowerCase()));

export function reasonText(reason: Reason): string {
  switch (reason.code) {
    case "missing_yours":
      return `Add your ${namesOf(reason.types)} for a fuller comparison.`;
    case "missing_store":
      return `The source did not supply the ${namesOf(reason.types)} for every size, so we could not compare it.`;
    case "sizes_without_data":
      return `There are no usable measurements for ${list.format(reason.sizes)}.`;
    case "rough_measurements":
      return `Measure your ${namesOf(reason.types)} again with a tape for a surer answer.`;
    case "close_call":
      return `You are between ${list.format(reason.sizes)}.`;
    case "uneven":
      return `This size is clearly loose at the ${namesOf(reason.types)}, but a smaller one would be too tight elsewhere.`;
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
