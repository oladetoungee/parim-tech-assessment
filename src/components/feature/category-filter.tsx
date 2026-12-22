import { ChevronDownIcon } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/schedule/categories";
import type { CategoryKey } from "@/lib/schedule/types";

type CategoryFilterProps = {
  selected: CategoryKey[];
  onChange: (selected: CategoryKey[]) => void;
};

export function CategoryFilter({ selected, onChange }: CategoryFilterProps) {
  const toggle = (key: CategoryKey, on: boolean) =>
    onChange(on ? CATEGORY_KEYS.filter((k) => k === key || selected.includes(k)) : selected.filter((k) => k !== key));

  return (
    <div className="flex items-center justify-between gap-4">
      <ul aria-label="Selected categories" className="flex flex-wrap items-center gap-3">
        {selected.length === 0 ? (
          <li className="text-xs text-muted">Nothing selected</li>
        ) : (
          CATEGORIES.filter((category) => selected.includes(category.key)).map((category) => (
            <li key={category.key}>
              <Chip
                dotClassName={category.className.dot}
                onRemove={() => toggle(category.key, false)}
                removeLabel={`Remove ${category.label}`}
              >
                {category.label}
                {category.time ? <span className="font-normal text-subtle">({category.time})</span> : null}
              </Chip>
            </li>
          ))
        )}
      </ul>
      <DropdownMenu>
        <DropdownMenuTrigger className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-sm border border-border bg-surface pr-2 pl-2.5 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-primary">
          Category: <span className="font-bold">{summaryLabel(selected)}</span>
          <ChevronDownIcon className="size-4.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {CATEGORIES.map((category) => (
            <DropdownMenuCheckboxItem
              key={category.key}
              checked={selected.includes(category.key)}
              onCheckedChange={(on) => toggle(category.key, on)}
              onSelect={(event) => event.preventDefault()}
            >
              <span aria-hidden="true" className={`size-2 rounded-full ${category.className.dot}`} />
              {category.label}
            </DropdownMenuCheckboxItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onChange(CATEGORY_KEYS)}>Select all</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onChange([])}>Clear</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function summaryLabel(selected: CategoryKey[]) {
  if (selected.length === CATEGORY_KEYS.length) return "All";
  if (selected.length === 0) return "None";
  if (selected.length === 1) return CATEGORIES.find((category) => category.key === selected[0])?.label;
  return "Multiple";
}
