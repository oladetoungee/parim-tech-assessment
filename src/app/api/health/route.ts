import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db/client";

export async function GET() {
  await connection();
  await db.run(sql`select 1`);
  return Response.json({ status: "ok" });
}
