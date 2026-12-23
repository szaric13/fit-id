import {
  Heart,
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
    emptyTitle: "No catalogs yet",
    description:
      "Products will appear here once a catalog is imported. Each one will show its source, market and last update.",
  },
  wardrobe: {
    slug: "wardrobe",
    label: "Wardrobe",
    icon: Shirt,
    emptyTitle: "Your wardrobe is empty",
    description:
      "Pieces you own will be kept here with their size, purchase date and your notes on how they fit.",
  },
  wishlist: {
    slug: "wishlist",
    label: "Wishlist",
    icon: Heart,
    emptyTitle: "Nothing saved yet",
    description:
      "Save products you are considering and come back to them with your size guidance attached.",
  },
  tryOn: {
    slug: "try-on",
    label: "Try-On",
    icon: ScanLine,
    emptyTitle: "No try-on sessions",
    description:
      "Your simulations will be private to you, and you will be able to delete them at any time.",
  },
} satisfies Record<string, AppSection>;

export const appSections: readonly AppSection[] =
  Object.values(appSectionsByKey);
