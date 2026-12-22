import { handler } from "@/server/http";
import { listMembers } from "@/server/queries/expenses";

export const GET = handler(async () => Response.json(await listMembers()));
