import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { getDbConfig } from "./config";
import * as schema from "./schema";

const config = getDbConfig();

const client = createClient(
  config.kind === "turso"
    ? { url: config.url, authToken: config.authToken }
    : { url: config.url },
);

export const db = drizzle(client, { schema });
export const dbKind = config.kind;
