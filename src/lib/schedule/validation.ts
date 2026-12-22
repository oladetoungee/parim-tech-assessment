import { z } from "zod";
import { CATEGORY_KEYS } from "./categories";
import type { CategoryKey } from "./types";

/* Shape checks shared by the entry form and the API. The booking rules live in rules.ts. */

export const entryInputSchema = z.object({
  employeeId: z.string().min(1, "Choose a person."),
  category: z.enum(CATEGORY_KEYS as [CategoryKey, ...CategoryKey[]], { message: "Choose a category." }),
  startDate: z.iso.date("Enter a start date."),
  endDate: z.iso.date("Enter an end date."),
  note: z
    .string()
    .trim()
    .max(500, "Keep the note under 500 characters.")
    .nullish()
    .transform((note) => note || null),
});

export type EntryFormValues = z.input<typeof entryInputSchema>;
export type EntryInput = z.output<typeof entryInputSchema>;

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use a month like 2026-04.");
