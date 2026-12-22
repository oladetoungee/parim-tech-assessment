import {
  Car,
  CircleEllipsis,
  Clapperboard,
  HeartPulse,
  House,
  ShoppingCart,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { CATEGORY_IDS, type CategoryId } from "@/lib/schemas/expense";

type CategoryMeta = {
  label: string;
  icon: LucideIcon;
  /** Icon/text colour, a soft tile behind it, and a fill for bars. All are tokens. */
  text: string;
  tile: string;
  fill: string;
};

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  groceries: { label: "Groceries", icon: ShoppingCart, text: "text-cat-groceries", tile: "bg-cat-groceries-subtle", fill: "bg-cat-groceries" },
  transport: { label: "Transport", icon: Car, text: "text-cat-transport", tile: "bg-cat-transport-subtle", fill: "bg-cat-transport" },
  housing: { label: "Housing", icon: House, text: "text-cat-housing", tile: "bg-cat-housing-subtle", fill: "bg-cat-housing" },
  dining: { label: "Dining", icon: UtensilsCrossed, text: "text-cat-dining", tile: "bg-cat-dining-subtle", fill: "bg-cat-dining" },
  health: { label: "Health", icon: HeartPulse, text: "text-cat-health", tile: "bg-cat-health-subtle", fill: "bg-cat-health" },
  entertainment: {
    label: "Entertainment",
    icon: Clapperboard,
    text: "text-cat-entertainment",
    tile: "bg-cat-entertainment-subtle",
    fill: "bg-cat-entertainment",
  },
  other: { label: "Other", icon: CircleEllipsis, text: "text-cat-other", tile: "bg-cat-other-subtle", fill: "bg-cat-other" },
};

export const CATEGORY_OPTIONS = CATEGORY_IDS.map((id) => ({ id, ...CATEGORIES[id] }));
