import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { resolveDatabaseConfig } from "./config";
import * as schema from "./schema";

const client = createClient(resolveDatabaseConfig(process.env));

export const db = drizzle(client, { schema });
