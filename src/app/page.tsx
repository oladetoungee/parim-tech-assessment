import { connection } from "next/server";
import { ScheduleScreen } from "@/components/feature/schedule-screen";

export default async function Home() {
  // Per request, so "today" is never frozen at build time.
  await connection();
  const today = new Date().toISOString().slice(0, 10);
  return <ScheduleScreen today={today} />;
}
