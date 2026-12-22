import type { NextRequest } from "next/server";
import { getSchedule, parseMonth, respond } from "@/lib/schedule/server";

export function GET(request: NextRequest) {
  return respond(async () => Response.json(await getSchedule(parseMonth(request.nextUrl.searchParams.get("month")))));
}
