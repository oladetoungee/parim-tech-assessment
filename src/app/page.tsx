import { ScheduleScreen } from "@/components/feature/schedule-screen";
import type { MockState } from "@/lib/schedule/mock";

const MOCK_STATES: MockState[] = ["ready", "loading", "empty", "error", "save-error"];

export default async function Home({ searchParams }: PageProps<"/">) {
  const { state } = await searchParams;
  const mockState = MOCK_STATES.find((value) => value === state) ?? "ready";
  const today = new Date().toISOString().slice(0, 10);
  return <ScheduleScreen today={today} mockState={mockState} />;
}
