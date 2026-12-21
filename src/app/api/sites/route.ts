import { listSites } from "@/features/shifts/server/service";
import { route } from "@/lib/server/http";

export const GET = route(async () => Response.json(await listSites()));
