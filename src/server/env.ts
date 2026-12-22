import "server-only";
import { z } from "zod";

const envSchema = z
  .object({
    TURSO_DATABASE_URL: z.string().min(1).optional(),
    TURSO_AUTH_TOKEN: z.string().min(1).optional(),
    VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
  })
  .refine(
    (env) => {
      const deployed = env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview";
      return !deployed || Boolean(env.TURSO_DATABASE_URL);
    },
    { message: "TURSO_DATABASE_URL is required on Vercel production and preview", path: ["TURSO_DATABASE_URL"] },
  );

export const env = envSchema.parse(process.env);
