import { CATEGORY_IDS } from "@/lib/schemas/expense";

/** The fixed category list (the same const as the Zod enum and the SQL CHECK). Static, so it is prerendered. */
export async function GET() {
  return Response.json(CATEGORY_IDS);
}
