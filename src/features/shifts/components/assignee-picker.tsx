"use client";

import { IconSearch } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState, type Ref } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { EmployeeSearchResult } from "@/lib/schemas/api";
import { useEmployeeSearch } from "../api/queries";

/**
 * Search people to add. A combobox: arrows move through the results, Enter adds
 * the highlighted person and Escape closes the list. People already on another
 * shift at this time still show, marked "Schedule conflict".
 */
export function AssigneePicker({
  inputRef,
  disabled,
  addedIds,
  window,
  excludeShiftId,
  onAdd,
  describedBy,
}: {
  inputRef?: Ref<HTMLInputElement>;
  disabled?: boolean;
  addedIds: string[];
  window: { start: string; end: string } | null;
  excludeShiftId?: string;
  onAdd: (person: EmployeeSearchResult) => void;
  describedBy?: string;
}) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 200);
    return () => clearTimeout(id);
  }, [query]);

  const search = useEmployeeSearch(
    { q: debounced, start: window?.start, end: window?.end, excludeShiftId },
    open && !disabled,
  );
  const results = search.data?.employees ?? [];
  const activeIndex = Math.min(active, Math.max(0, results.length - 1));
  const optionId = (i: number) => `${listId}-option-${i}`;

  const choose = (person: EmployeeSearchResult | undefined) => {
    if (!person || addedIds.includes(person.id)) return;
    onAdd(person);
    setQuery("");
    setActive(0);
  };

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const expanded = open && !disabled;

  return (
    <div className="relative" data-combobox-open={expanded || undefined}>
      <Input
        ref={inputRef}
        role="combobox"
        aria-label="Search people to assign"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-describedby={describedBy}
        aria-activedescendant={expanded && results.length ? optionId(activeIndex) : undefined}
        placeholder="Type to search"
        autoComplete="off"
        disabled={disabled}
        value={query}
        leading={<IconSearch className="size-4" />}
        className="h-12 text-base font-normal"
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) setOpen(true);
            else setActive((i) => Math.min(i + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === "Home" && open) {
            setActive(0);
          } else if (e.key === "End" && open) {
            setActive(results.length - 1);
          } else if (e.key === "Enter") {
            if (expanded) {
              e.preventDefault();
              choose(results[activeIndex]);
            }
          } else if (e.key === "Escape" && expanded) {
            // The drawer ignores this Escape (see data-combobox-open), so only the list closes.
            setOpen(false);
          }
        }}
      />
      {expanded ? (
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-sm border border-border bg-surface shadow-drawer">
          <ul ref={listRef} id={listId} role="listbox" aria-label="People" className="max-h-72 overflow-y-auto p-1">
            {results.map((person, i) => {
              const added = addedIds.includes(person.id);
              return (
                <li
                  key={person.id}
                  id={optionId(i)}
                  data-index={i}
                  role="option"
                  aria-selected={i === activeIndex}
                  aria-disabled={added || undefined}
                  // Keep focus in the input while clicking.
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => setActive(i)}
                  onClick={() => choose(person)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-sm px-2 py-2",
                    i === activeIndex && "bg-tint-strong",
                    added && "cursor-default opacity-60",
                  )}
                >
                  <Avatar name={person.name} src={person.avatarUrl} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-bold text-foreground">{person.name}</span>
                    <span className="text-xs text-muted">
                      {person.role} · {formatMoney(person.hourlyRateCents)}/h
                    </span>
                  </span>
                  {added ? (
                    <Badge>Added</Badge>
                  ) : person.conflict ? (
                    <Badge tone="danger">! Schedule conflict</Badge>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div role="status" aria-live="polite" className="px-3 pb-2 text-xs text-muted empty:hidden">
            {search.isPending ? (
              <span className="flex items-center gap-2 pt-2">
                <Spinner /> Searching
              </span>
            ) : search.isError ? (
              <span className="pt-2 text-danger-text">Search failed. Type again to retry.</span>
            ) : results.length === 0 ? (
              <span className="block pt-2">Nobody matches “{debounced}”</span>
            ) : (
              <span className="sr-only">{results.length} people found</span>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
