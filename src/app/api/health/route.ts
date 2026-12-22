import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/server/db";

export async function GET() {
  await connection();
  try {
    await db.run(sql`select 1`);
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "error" }, { status: 503 });
  }
}
