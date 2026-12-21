import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db, dbKind } from "@/db/client";

export async function GET() {
  await connection();
  await db.run(sql`select 1`);
  return Response.json({ ok: true, database: dbKind });
}
