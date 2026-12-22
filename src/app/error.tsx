"use client";

import { ErrorState } from "@/components/states";

/** Last line of defence: a render error shows a retry instead of a blank page. */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState className="rounded-lg border bg-card" onRetry={reset} />;
}
