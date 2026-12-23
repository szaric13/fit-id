import { categories } from "@/lib/catalog/definitions";

export const wardrobeCategories = { ...categories, other: "Other" } as const;

export const wardrobeStatuses = {
  owned: "In my wardrobe",
  ordered: "On its way",
  returned: "Returned",
} as const;

export type WardrobeStatus = keyof typeof wardrobeStatuses;
