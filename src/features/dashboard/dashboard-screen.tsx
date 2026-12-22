"use client";

import {
  Banknote,
  CalendarDays,
  ChartColumn,
  ChartPie,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Plus,
  Receipt,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { cn } from "cn";
import { PageHeader } from "@/components/layout/app-shell";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CATEGORIES } from "@/features/expenses/categories";
import { CategoryIcon } from "@/features/expenses/components/category-badge";
import { MemberAvatar, memberTone } from "@/features/expenses/components/member-avatar";
import { useDashboard, useMembers } from "@/features/expenses/queries";
import { addMonths, formatMonth, formatMonthShort, isIsoMonth, monthOf, todayLocal } from "@/lib/dates";
import { formatEur, formatEurCompact } from "@/lib/money";
import { percentChange, roundedPercents } from "@/lib/percent";
import type { Dashboard, Member } from "@/lib/schemas/expense";
import { useSearchState } from "@/lib/use-search-state";

export function DashboardScreen() {
  const { params, set } = useSearchState();
  const monthParam = params.get("month");
  const thisMonth = monthOf(todayLocal());
  const month = isIsoMonth(monthParam) ? monthParam : thisMonth;
  const query = useDashboard(month);
  const members = useMembers();
  const go = (m: string) => set({ month: m === thisMonth ? null : m });

  return (
    <>
      <PageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        description="Where the money went this month."
        actions={
          <div className="flex items-center gap-1 rounded-md border bg-card p-1">
            <Button variant="ghost" size="icon-sm" aria-label="Previous month" onClick={() => go(addMonths(month, -1))}>
              <ChevronLeft />
            </Button>
            <span className="flex min-w-40 items-center justify-center gap-2 text-sm font-medium" aria-live="polite">
              <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
              {formatMonth(month)}
            </span>
            <Button variant="ghost" size="icon-sm" aria-label="Next month" onClick={() => go(addMonths(month, 1))}>
              <ChevronRight />
            </Button>
          </div>
        }
      />

      {query.isPending ? (
        <DashboardSkeleton />
      ) : query.isError ? (
        <ErrorState className="rounded-lg border bg-card" onRetry={() => query.refetch()} />
      ) : (
        <div className={cn("space-y-6 transition-opacity", query.isPlaceholderData && "opacity-60")}>
          <Kpis data={query.data} />
          {query.data.count === 0 ? (
            <EmptyState
              className="rounded-lg border bg-card"
              icon={ChartPie}
              title={`Nothing spent in ${formatMonth(month)}`}
              description="Once there are expenses this month, you'll see them split by category and by person here."
              action={
                <Button asChild>
                  <Link href="/expenses">
                    <Plus /> Add an expense
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-3">
              <ByCategory data={query.data} className="lg:col-span-2" />
              <ByMember data={query.data} members={members.data} />
            </div>
          )}
          <Trend data={query.data} onSelect={go} />
        </div>
      )}
    </>
  );
}

function Kpis({ data }: { data: Dashboard }) {
  const change = percentChange(data.totalCents, data.previousTotalCents);
  const previous = formatMonthShort(addMonths(data.month, -1));
  const top = data.byCategory[0];
  const average = data.count ? Math.round(data.totalCents / data.count) : 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Kpi icon={Banknote} label="Total spent" value={formatEur(data.totalCents)} hint={`${previous}: ${formatEur(data.previousTotalCents)}`} />
      <Kpi
        icon={Receipt}
        label="Expenses"
        value={String(data.count)}
        hint={data.count ? `${formatEur(average)} on average` : "None yet"}
      />
      <Kpi
        icon={change === null ? Sparkles : change > 0 ? TrendingUp : TrendingDown}
        tone={change === null || change === 0 ? "neutral" : change > 0 ? "up" : "down"}
        label={`Vs ${previous}`}
        value={change === null ? (data.totalCents ? "New" : "—") : `${change > 0 ? "+" : ""}${change}%`}
        hint={
          change === null
            ? `Nothing was spent in ${previous}`
            : `${formatEur(Math.abs(data.totalCents - data.previousTotalCents))} ${data.totalCents >= data.previousTotalCents ? "more" : "less"}`
        }
      />
      {top ? (
        <Kpi
          iconNode={<CategoryIcon category={top.category} />}
          label="Top category"
          value={CATEGORIES[top.category].label}
          hint={`${formatEur(top.totalCents)} · ${Math.round((top.totalCents / data.totalCents) * 100)}% of the month`}
        />
      ) : (
        <Kpi icon={ChartPie} label="Top category" value="—" hint="No expenses yet" />
      )}
    </div>
  );
}

function Kpi({ icon: Icon, iconNode, label, value, hint, tone = "neutral" }: {
  icon?: LucideIcon;
  iconNode?: ReactNode;
  label: string;
  value: string;
  hint: string;
  tone?: "neutral" | "up" | "down";
}) {
  return (
    <Card className="gap-3 py-5">
      <CardContent className="space-y-3 px-5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">{label}</span>
          {iconNode ?? (
            Icon && (
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-md",
                  tone === "neutral" && "bg-accent text-accent-foreground",
                  tone === "up" && "bg-warning-subtle text-warning",
                  tone === "down" && "bg-success-subtle text-success",
                )}
              >
                <Icon className="size-4" aria-hidden />
              </span>
            )
          )}
        </div>
        <p className="truncate text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        <p className="truncate text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

function SectionCard({ icon: Icon, title, description, className, children }: {
  icon: LucideIcon;
  title: string;
  description: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("gap-4", className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-4 text-muted-foreground" aria-hidden />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** Bars as HTML rows: each has the category's icon, and a tooltip with the count and average. */
function ByCategory({ data, className }: { data: Dashboard; className?: string }) {
  const percents = roundedPercents(data.byCategory.map((c) => c.totalCents));
  const max = Math.max(...data.byCategory.map((c) => c.totalCents));
  return (
    <SectionCard icon={ChartColumn} title="Spending by category" description="Hover a bar for details." className={className}>
      <ul className="space-y-3">
        {data.byCategory.map((c, i) => {
          const meta = CATEGORIES[c.category];
          return (
            <li key={c.category}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    tabIndex={0}
                    className="group flex items-center gap-3 rounded-md outline-offset-4"
                    aria-label={`${meta.label}: ${formatEur(c.totalCents)}, ${percents[i]}%`}
                  >
                    <CategoryIcon category={c.category} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-medium">{meta.label}</span>
                        <span className="tabular-nums">
                          <span className="font-semibold">{formatEur(c.totalCents)}</span>
                          <span className="ml-2 inline-block w-9 text-right text-muted-foreground">{percents[i]}%</span>
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn("h-full rounded-full transition-all group-hover:opacity-80", meta.fill)}
                          style={{ width: `${(c.totalCents / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" align="end" className="space-y-0.5">
                  <p className="font-medium">{meta.label}</p>
                  <p>
                    {c.count} {c.count === 1 ? "expense" : "expenses"} · {formatEur(Math.round(c.totalCents / c.count))} average
                  </p>
                  <p>{percents[i]}% of {formatMonth(data.month)}</p>
                </TooltipContent>
              </Tooltip>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}

/** Who paid what: one split bar, and a row per person. */
function ByMember({ data, members }: { data: Dashboard; members: Member[] | undefined }) {
  const percents = roundedPercents(data.byMember.map((m) => m.totalCents));
  const rows = data.byMember.map((m, i) => ({ ...m, member: members?.find((x) => x.id === m.memberId), percent: percents[i]! }));
  return (
    <SectionCard icon={Users} title="Who paid" description="Each person's share of the month.">
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted">
        {rows.map((r) =>
          r.totalCents > 0 ? (
            <Tooltip key={r.memberId}>
              <TooltipTrigger asChild>
                <div
                  className={cn("h-full first:rounded-l-full last:rounded-r-full", memberTone(members, r.memberId).fill)}
                  style={{ width: `${r.percent}%` }}
                  aria-label={`${r.member?.name}: ${r.percent}%`}
                />
              </TooltipTrigger>
              <TooltipContent>
                {r.member?.name} paid {formatEur(r.totalCents)} ({r.percent}%)
              </TooltipContent>
            </Tooltip>
          ) : null,
        )}
      </div>
      <ul className="mt-5 space-y-4">
        {rows.map((r) => (
          <li key={r.memberId} className="flex items-center gap-3">
            <MemberAvatar member={r.member} members={members} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{r.member?.name ?? r.memberId}</p>
              <p className="text-xs text-muted-foreground">
                {r.count} {r.count === 1 ? "expense" : "expenses"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold tabular-nums">{formatEur(r.totalCents)}</p>
              <p className="text-xs text-muted-foreground tabular-nums">{r.percent}%</p>
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

type TrendPoint = Dashboard["trend"][number] & { label: string; change: number | null };

function Trend({ data, onSelect }: { data: Dashboard; onSelect: (month: string) => void }) {
  const points: TrendPoint[] = data.trend.map((t, i) => ({
    ...t,
    label: formatMonthShort(t.month),
    change: i > 0 ? percentChange(t.totalCents, data.trend[i - 1]!.totalCents) : null,
  }));
  return (
    <SectionCard icon={ChartColumn} title="Last 6 months" description="Hover a month for details, click to open it.">
      <ChartContainer config={{ totalCents: { label: "Spent", color: "var(--color-chart-1)" } }} className="aspect-auto h-chart w-full">
        <BarChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => formatEurCompact(v)} />
          <ChartTooltip
            cursor={{ radius: 6 }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as TrendPoint | undefined;
              if (!active || !p) return null;
              return (
                <div className="grid min-w-40 gap-1 rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
                  <p className="font-medium">{formatMonth(p.month)}</p>
                  <p className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Spent</span>
                    <span className="font-semibold tabular-nums">{formatEur(p.totalCents)}</span>
                  </p>
                  {p.change !== null && (
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Vs month before</span>
                      <span className={cn("font-medium tabular-nums", p.change > 0 ? "text-warning" : "text-success")}>
                        {p.change > 0 ? "+" : ""}
                        {p.change}%
                      </span>
                    </p>
                  )}
                </div>
              );
            }}
          />
          <Bar dataKey="totalCents" isAnimationActive={false} radius={[4, 4, 0, 0]} className="cursor-pointer" onClick={(d) => onSelect((d.payload as TrendPoint).month)}>
            {points.map((p) => (
              <Cell key={p.month} fill={p.month === data.month ? "var(--color-primary)" : "var(--color-chart-1)"} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </SectionCard>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-lg" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-lg lg:col-span-2" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
      <Skeleton className="h-80 rounded-lg" />
    </div>
  );
}

export function DashboardScreenSkeleton() {
  return (
    <div aria-busy="true">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
        <Skeleton className="h-10 w-56" />
      </div>
      <DashboardSkeleton />
    </div>
  );
}
