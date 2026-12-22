import { cn } from "cn";
import type { CategoryId } from "@/lib/schemas/expense";
import { CATEGORIES } from "../categories";

/** The category's icon on its own colour tile, so it's recognised before it's read. */
export function CategoryIcon({ category, size = "md", className }: {
  category: CategoryId;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { icon: Icon, text, tile } = CATEGORIES[category];
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md",
        text,
        tile,
        size === "sm" && "size-5 [&_svg]:size-3",
        size === "md" && "size-8 [&_svg]:size-4",
        size === "lg" && "size-10 [&_svg]:size-5",
        className,
      )}
    >
      <Icon />
    </span>
  );
}

export function CategoryBadge({ category, className }: { category: CategoryId; className?: string }) {
  const { label } = CATEGORIES[category];
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm text-foreground", className)}>
      <CategoryIcon category={category} size="sm" />
      {label}
    </span>
  );
}
