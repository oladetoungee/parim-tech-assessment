import { Suspense } from "react";
import { SideNav } from "@/components/side-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { ShiftsApp } from "@/features/shifts/shifts-app";

export default function ShiftsPage() {
  return (
    <div className="flex h-dvh flex-col bg-ink-1 md:flex-row">
      <SideNav />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col md:p-2">
        {/* The week and the open shift come from the URL, which is only known per request. */}
        <Suspense fallback={<ShellFallback />}>
          <ShiftsApp />
        </Suspense>
      </main>
    </div>
  );
}

function ShellFallback() {
  return (
    <div className="flex h-full flex-col gap-4 bg-background p-4 md:rounded-2xl" role="status" aria-label="Loading shifts">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-full w-full" />
    </div>
  );
}
