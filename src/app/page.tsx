import { ScheduleScreen } from "@/components/feature/schedule-screen";

export default function Home() {
  const today = new Date().toISOString().slice(0, 10);
  return <ScheduleScreen today={today} />;
}
