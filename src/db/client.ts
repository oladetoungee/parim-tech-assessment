import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { getDatabaseConfig } from "@/lib/env";
import * as schema from "./schema";

export const db = drizzle(createClient(getDatabaseConfig()), { schema });
