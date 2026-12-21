"use client";

import { IconExclamationMark, IconSearch } from "@tabler/icons-react";
import { useEffect, useId, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { EmployeeSearchResult } from "@/lib/schemas/api";
import { useEmployeeSearch } from "../queries";

type AssigneePickerProps = {
  selectedIds: string[];
  /** The shift's times, so the search can flag people who are already busy. */
  start?: string;
  end?: string;
  excludeShiftId?: string;
  disabled?: boolean;
  onPick: (employee: EmployeeSearchResult) => void;
};

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

/** "Type to search" for employees. People already in an overlapping shift still show, marked. */
export function AssigneePicker({ selectedIds, start, end, excludeShiftId, disabled, onPick }: AssigneePickerProps) {
  const [query, setQuery] = useState("");
  const q = useDebounced(query, 250);
  const search = useEmployeeSearch({ q, start, end, excludeShiftId });
  const listId = useId();
  const open = query.trim().length > 0 && !disabled;

  return (
    <div className="relative w-full">
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setQuery("")}
        placeholder="Type to search"
        aria-label="Search employees"
        aria-controls={open ? listId : undefined}
        aria-expanded={open}
        disabled={disabled}
        leading={<IconSearch className="size-4" />}
        trailing={search.isFetching ? <Spinner label="Searching" /> : undefined}
        boxClassName="px-4 py-3"
        className="text-b1 font-normal"
      />
      {open && (
        <div
          id={listId}
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-2xl border border-border bg-surface p-1 shadow-xl"
        >
          {search.isError ? (
            <p role="alert" className="p-3 text-b2 text-error-text">
              Search failed.{" "}
              <button type="button" className="font-bold underline" onClick={() => search.refetch()}>
                Try again
              </button>
            </p>
          ) : search.data && search.data.length === 0 ? (
            <p className="p-3 text-b2 text-fg-subtitle">Nobody matches “{query}”.</p>
          ) : !search.data ? (
            <p className="p-3 text-b2 text-fg-subtitle">Searching…</p>
          ) : (
            <ul aria-label="Employees">
              {search.data.map((e) => {
                const added = selectedIds.includes(e.id);
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      disabled={added}
                      onClick={() => {
                        onPick(e);
                        setQuery("");
                      }}
                      className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-tint disabled:opacity-50"
                    >
                      <Avatar name={e.name} src={e.avatarUrl} size="md" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-b2 font-bold text-fg">{e.name}</span>
                        <span className="text-b3 text-fg-subtitle">{e.role}</span>
                      </span>
                      {added ? (
                        <span className="text-b3 text-fg-subtitle">Added</span>
                      ) : e.conflict ? (
                        <Badge tone="error" icon={<IconExclamationMark className="size-4" />}>
                          Schedule conflict
                        </Badge>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
