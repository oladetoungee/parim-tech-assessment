import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function ScheduleSkeleton() {
  return (
    <div role="status" aria-label="Loading schedule" className="flex flex-col gap-5">
      <Skeleton className="h-19" />
      <Skeleton className="h-7.5 w-1/3" />
      <div className="flex h-table flex-col overflow-hidden rounded-sm border border-border bg-surface">
        <div className="flex h-header items-center gap-4 border-b border-border px-5">
          <Skeleton className="h-4 w-name-col" />
        </div>
        {Array.from({ length: 8 }, (_, row) => (
          <div key={row} className="flex h-row items-center gap-4 border-b border-border px-5">
            <Skeleton className="size-avatar rounded-full" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="ml-auto h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScheduleError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex h-table flex-col items-center justify-center gap-4 rounded-sm border border-border bg-surface">
      <p className="text-base font-bold text-ink">Could not load the schedule</p>
      <p className="text-sm text-muted">{message}</p>
      <Button variant="primary" onClick={onRetry}>
        Reload
      </Button>
    </div>
  );
}
