import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ShiftsScreen } from "@/features/shifts/components/shifts-screen";

export default function ShiftsPage() {
  return (
    <AppShell>
      <h1 className="sr-only">Shifts</h1>
      {/* The screen reads ?week= and ?shift= from the URL, so it renders in the browser. */}
      <Suspense fallback={<div className="flex-1 animate-pulse rounded-4xl bg-surface-secondary shadow-frame" />}>
        <ShiftsScreen />
      </Suspense>
    </AppShell>
  );
}
