import { createEntry, parseEntry, respond } from "@/lib/schedule/server";

export function POST(request: Request) {
  return respond(async () => Response.json(await createEntry(await parseEntry(request)), { status: 201 }));
}
