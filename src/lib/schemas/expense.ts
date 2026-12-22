/*
 * Single source of truth for expenses. The form uses expenseFormSchema through zodResolver,
 * the API (step 2) uses expenseInputSchema, and the response schemas type the fixtures today.
 */
import { z } from "zod";
import { isIsoDate } from "@/lib/dates";
import { MAX_AMOUNT_CENTS, parseAmountToCents } from "@/lib/money";

export const CATEGORY_IDS = ["groceries", "transport", "housing", "dining", "health", "entertainment", "other"] as const;
export const categorySchema = z.enum(CATEGORY_IDS);
export type CategoryId = z.infer<typeof categorySchema>;

export const DESCRIPTION_MAX = 140;

export const expenseFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, "Enter an amount")
    .refine((v) => parseAmountToCents(v) !== null, "Use a number with up to 2 decimals, like 48.60")
    .refine((v) => (parseAmountToCents(v) ?? 0) > 0, "Amount must be more than €0")
    .refine((v) => (parseAmountToCents(v) ?? 0) <= MAX_AMOUNT_CENTS, "Amount can't be more than €1,000,000"),
  date: z
    .string()
    .refine(isIsoDate, "Pick a valid date")
    .refine((v) => v >= "2000-01-01" && v <= "2100-12-31", "Pick a date between 2000 and 2100"),
  category: categorySchema,
  memberId: z.string().min(1, "Choose who paid"),
  description: z.string().trim().max(DESCRIPTION_MAX, `Keep it under ${DESCRIPTION_MAX} characters`),
});
export type ExpenseFormValues = z.input<typeof expenseFormSchema>;

/** What the API accepts: the form plus the client id, with the amount in cents and an empty description as null. */
export const expenseInputSchema = expenseFormSchema
  .extend({ id: z.uuid() })
  .transform(({ amount, description, ...rest }) => ({
    ...rest,
    amountCents: parseAmountToCents(amount)!,
    description: description === "" ? null : description,
  }));
export type ExpenseInput = z.output<typeof expenseInputSchema>;

export const memberSchema = z.object({ id: z.string(), name: z.string() });
export type Member = z.infer<typeof memberSchema>;

export const expenseSchema = z.object({
  id: z.string(),
  amountCents: z.number().int().positive(),
  date: z.string(),
  category: categorySchema,
  memberId: z.string(),
  description: z.string().nullable(),
  version: z.number().int(),
  createdAt: z.number(),
  updatedAt: z.number(),
});
export type Expense = z.infer<typeof expenseSchema>;

export const expensePageSchema = z.object({
  items: z.array(expenseSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
});
export type ExpensePage = z.infer<typeof expensePageSchema>;

export const dashboardSchema = z.object({
  month: z.string(),
  totalCents: z.number().int(),
  count: z.number().int(),
  previousTotalCents: z.number().int(),
  byCategory: z.array(z.object({ category: categorySchema, totalCents: z.number().int(), count: z.number().int() })),
  byMember: z.array(z.object({ memberId: z.string(), totalCents: z.number().int(), count: z.number().int() })),
  trend: z.array(z.object({ month: z.string(), totalCents: z.number().int() })),
});
export type Dashboard = z.infer<typeof dashboardSchema>;
