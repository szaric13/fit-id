import {
  Heart,
  History,
  Home,
  Ruler,
  ScanLine,
  Shirt,
  Store,
  type LucideIcon,
} from "lucide-react";

export const marketingNavigation = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#smart-size", label: "Smart Size" },
  { href: "/#virtual-try-on", label: "Try-On" },
  { href: "/#wardrobe", label: "Wardrobe" },
  { href: "/#brands", label: "Brands" },
] as const;

export type AppSection = {
  slug: string;
  label: string;
  icon: LucideIcon;
  description: string;
  /** Shown until the area is built. */
  emptyTitle?: string;
};

export const appHome = { href: "/app", label: "Overview", icon: Home } as const;

/** Single source for the shell navigation and the placeholder pages. */
export const appSectionsByKey = {
  fitId: {
    slug: "fit-id",
    label: "My Fit ID",
    icon: Ruler,
    description:
      "Your height, body measurements and preferred fit, in one place.",
  },
  explore: {
    slug: "explore",
    label: "Explore",
    icon: Store,
    description:
      "Browse products by market, brand and size, with the source and last update shown on each one.",
  },
  wardrobe: {
    slug: "wardrobe",
    label: "Wardrobe",
    icon: Shirt,
    description:
      "The pieces you own, with their size, purchase date and how they fit you.",
  },
  wishlist: {
    slug: "wishlist",
    label: "Wishlist",
    icon: Heart,
    description:
      "Products you are considering, each with its price and your suggested size.",
  },
  tryOn: {
    slug: "try-on",
    label: "Try-On",
    icon: ScanLine,
    emptyTitle: "No try-on sessions",
    description:
      "Your simulations will be private to you, and you will be able to delete them at any time.",
  },
  history: {
    slug: "history",
    label: "Size history",
    icon: History,
    description: "The sizes that Smart Size suggested to you.",
  },
} satisfies Record<string, AppSection>;

export const appSections: readonly AppSection[] =
  Object.values(appSectionsByKey);
