"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Ellipsis,
  Pencil,
  Plus,
  Receipt,
  Trash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, ErrorState } from "@/components/states";
import { formatDate } from "@/lib/dates";
import { formatEur } from "@/lib/money";
import { PAGE_SIZES, pageBounds, pageCount, pageWindow } from "@/lib/pagination";
import type { Expense } from "@/lib/schemas/expense";
import { CATEGORIES } from "../categories";
import { useExpensePage, useMembers } from "../queries";
import { CategoryBadge, CategoryIcon } from "./category-badge";
import { MemberAvatar, MemberName } from "./member-avatar";

type Actions = {
  onAdd: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
};

export function ExpenseList({ page, pageSize, onPageChange, onPageSizeChange, ...actions }: Actions & {
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const query = useExpensePage(page, pageSize);
  const members = useMembers();

  if (query.isPending) return <ExpenseListSkeleton rows={pageSize > 10 ? 10 : pageSize} />;
  if (query.isError) return <ErrorState className="rounded-lg border bg-card" onRetry={() => query.refetch()} />;

  const { items, total } = query.data;
  if (total === 0) {
    return (
      <EmptyState
        className="rounded-lg border bg-card"
        icon={Receipt}
        title="No expenses yet"
        description="Add the first one and it will show up here and on the calendar."
        action={
          <Button onClick={actions.onAdd}>
            <Plus /> Add expense
          </Button>
        }
      />
    );
  }

  const memberById = (id: string) => members.data?.find((m) => m.id === id);
  // The server clamps a page past the end; follow it so the URL and pager agree.
  const current = query.data.page;

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      {/* Desktop: a table. */}
      <Table className="hidden md:table">
        <TableHeader>
          <TableRow className="hover:bg-clear">
            <TableHead className="pl-4">Date</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Paid by</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="w-12 pr-4">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((e) => (
            <TableRow key={e.id}>
              <TableCell className="pl-4 text-muted-foreground tabular-nums">{formatDate(e.date)}</TableCell>
              <TableCell className="max-w-64 truncate font-medium">
                {e.description ?? <span className="text-subtle-foreground">No description</span>}
              </TableCell>
              <TableCell>
                <CategoryBadge category={e.category} />
              </TableCell>
              <TableCell>
                <MemberName member={memberById(e.memberId)} members={members.data} />
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{formatEur(e.amountCents)}</TableCell>
              <TableCell className="pr-4">
                <RowMenu expense={e} {...actions} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Mobile: cards. */}
      <ul className="divide-y md:hidden">
        {items.map((e) => (
          <li key={e.id} className="flex items-center gap-3 px-4 py-3">
            <CategoryIcon category={e.category} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{e.description ?? CATEGORIES[e.category].label}</p>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MemberAvatar member={memberById(e.memberId)} members={members.data} size="sm" className="size-4 text-xs" />
                {formatDate(e.date)}
              </p>
            </div>
            <span className="text-sm font-semibold tabular-nums">{formatEur(e.amountCents)}</span>
            <RowMenu expense={e} {...actions} />
          </li>
        ))}
      </ul>

      <Pagination
        page={current}
        pageSize={pageSize}
        total={total}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
}

function RowMenu({ expense, onEdit, onDelete }: Actions & { expense: Expense }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${expense.description ?? "expense"}`}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onEdit(expense)}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(expense)}>
          <Trash /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Pagination({ page, pageSize, total, onPageChange, onPageSizeChange }: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const pages = pageCount(total, pageSize);
  const { from, to } = pageBounds(page, pageSize, total);
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing <span className="font-medium text-foreground tabular-nums">{from}–{to}</span> of{" "}
        <span className="font-medium text-foreground tabular-nums">{total}</span>
      </p>
      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 sm:flex">
          <span className="text-sm text-muted-foreground" id="page-size-label">
            Rows
          </span>
          <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
            <SelectTrigger size="sm" aria-labelledby="page-size-label" className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-1">
          <PagerButton label="First page" disabled={page === 1} onClick={() => onPageChange(1)}>
            <ChevronsLeft />
          </PagerButton>
          <PagerButton label="Previous page" disabled={page === 1} onClick={() => onPageChange(page - 1)}>
            <ChevronLeft />
          </PagerButton>
          {pageWindow(page, pages).map((p, i) =>
            p === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-muted-foreground" aria-hidden>
                …
              </span>
            ) : (
              <Button
                key={p}
                variant={p === page ? "default" : "ghost"}
                size="icon-sm"
                className="hidden tabular-nums sm:inline-flex"
                aria-label={`Page ${p}`}
                aria-current={p === page ? "page" : undefined}
                onClick={() => onPageChange(p)}
              >
                {p}
              </Button>
            ),
          )}
          <PagerButton label="Next page" disabled={page === pages} onClick={() => onPageChange(page + 1)}>
            <ChevronRight />
          </PagerButton>
          <PagerButton label="Last page" disabled={page === pages} onClick={() => onPageChange(pages)}>
            <ChevronsRight />
          </PagerButton>
        </div>
      </div>
    </nav>
  );
}

function PagerButton({ label, children, ...props }: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button variant="outline" size="icon-sm" aria-label={label} {...props}>
      {children}
    </Button>
  );
}

/** Shaped like the real table, so nothing jumps when data arrives. */
export function ExpenseListSkeleton({ rows = 10 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card" aria-busy="true" aria-label="Loading expenses">
      <div className="hidden h-10 border-b bg-muted md:block" />
      <ul className="divide-y">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex h-14 items-center gap-4 px-4">
            <Skeleton className="size-8 rounded-md md:hidden" />
            <Skeleton className="hidden h-4 w-24 md:block" />
            <Skeleton className="h-4 flex-1 md:max-w-48" />
            <Skeleton className="hidden h-4 w-28 md:block" />
            <Skeleton className="hidden h-4 w-20 md:block" />
            <Skeleton className="ml-auto h-4 w-16" />
          </li>
        ))}
      </ul>
      <div className="flex h-14 items-center justify-between border-t px-4">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-8 w-48" />
      </div>
    </div>
  );
}

