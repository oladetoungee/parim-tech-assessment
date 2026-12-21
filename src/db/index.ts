import { drizzle } from "drizzle-orm/libsql";
import { dbConfig } from "./config";
import * as schema from "./schema";

export const db = drizzle({ connection: dbConfig(), schema });
