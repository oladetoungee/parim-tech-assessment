"use client";

import { IconPlus } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiProvider, useMockScenario } from "./api/api-provider";
import { useWeek } from "./api/queries";
import { BudgetDialog } from "./components/budget-dialog";
import { ShiftDrawer } from "./components/shift-drawer";
import { UiStateSwitcher } from "./components/ui-state-switcher";
import { WeekGrid } from "./components/week-grid";
import { WeekToolbar } from "./components/week-toolbar";
import { useNow } from "./hooks/use-now";
import { useShiftsUrl } from "./hooks/use-shifts-url";

/** The weekly shift view and its drawer. Reads the URL, so it renders inside Suspense. */
export function ShiftsApp() {
  const url = useShiftsUrl();
  return (
    <ApiProvider initialScenario={url.scenario}>
      <WeeklyShifts url={url} />
    </ApiProvider>
  );
}

function WeeklyShifts({ url }: { url: ReturnType<typeof useShiftsUrl> }) {
  const now = useNow();
  const week = useWeek(url.week);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [focusAssignees, setFocusAssignees] = useState(false);
  const [scenario, setScenario] = useMockScenario();

  // Keep the mock state in step with the URL (Back and forward included).
  useEffect(() => {
    if (url.scenario !== scenario) setScenario(url.scenario);
  }, [url.scenario, scenario, setScenario]);

  const open = (id: string, assign = false) => {
    setFocusAssignees(assign);
    url.openShift(id);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-background md:rounded-2xl md:shadow-panel">
      <WeekToolbar week={url.week} currentMonday={url.currentMonday} onWeekChange={url.setWeek} />
      <WeekGrid
        week={url.week}
        data={week.data}
        status={week.status}
        isFetching={week.isFetching}
        now={now}
        onRetry={() => void week.refetch()}
        onOpenShift={(id) => open(id)}
        onAssign={(id) => open(id, true)}
        onNewShift={() => open("new")}
        onOpenBudget={() => setBudgetOpen(true)}
      />

      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-30 flex items-end justify-between gap-3 sm:inset-x-4 sm:bottom-4">
        <div className="pointer-events-auto">
          <UiStateSwitcher value={scenario} onChange={url.setScenario} />
        </div>
        <Button
          variant="primary"
          size="fab"
          aria-label="New shift"
          className="pointer-events-auto"
          onClick={() => open("new")}
        >
          <IconPlus aria-hidden className="size-7" />
        </Button>
      </div>

      <BudgetDialog open={budgetOpen} onOpenChange={setBudgetOpen} week={url.week} data={week.data} />
      <ShiftDrawer
        shiftParam={url.shift}
        week={url.week}
        focusAssignees={focusAssignees}
        onClose={() => {
          setFocusAssignees(false);
          url.closeShift();
        }}
      />
    </div>
  );
}
