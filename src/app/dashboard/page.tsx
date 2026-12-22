import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardScreen, DashboardScreenSkeleton } from "@/features/dashboard/dashboard-screen";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardScreenSkeleton />}>
      <DashboardScreen />
    </Suspense>
  );
}
