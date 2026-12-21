import { z } from "zod";
import { countCharacters } from "@/lib/text";

export const NOTES_MAX = 120;

/**
 * The shift drawer's form. Dates are YYYY-MM-DD and times HH:mm, in Europe/London,
 * exactly as the manager typed them. Step 2 shares this schema with the Route Handler
 * and adds the business rules (end after start, 16h at most, the break inside the shift).
 * For now it only checks that what the form needs is filled in.
 */
export const shiftFormSchema = z
  .object({
    siteId: z.string().min(1, "Pick a site"),
    startDate: z.string().min(1, "Pick a date"),
    startTime: z.string().min(1, "Pick a time"),
    sameDay: z.boolean(),
    endDate: z.string(),
    endTime: z.string().min(1, "Pick a time"),
    hasBreak: z.boolean(),
    breakStart: z.string(),
    breakEnd: z.string(),
    isOpen: z.boolean(),
    assigneeIds: z.array(z.string()),
    notes: z.string().refine((v) => countCharacters(v) <= NOTES_MAX, `Notes can be up to ${NOTES_MAX} characters`),
    /** Sent when editing, so a save over someone else's edit is refused. */
    version: z.int().positive().optional(),
  })
  .superRefine((v, ctx) => {
    if (!v.sameDay && !v.endDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "Pick a date" });
    if (v.hasBreak && !v.breakStart) ctx.addIssue({ code: "custom", path: ["breakStart"], message: "Pick a time" });
    if (v.hasBreak && !v.breakEnd) ctx.addIssue({ code: "custom", path: ["breakEnd"], message: "Pick a time" });
    if (!v.isOpen && v.assigneeIds.length === 0) {
      ctx.addIssue({ code: "custom", path: ["assigneeIds"], message: "Add someone, or tick Open shift" });
    }
  });

export type ShiftFormValues = z.infer<typeof shiftFormSchema>;

export const emptyShiftForm: ShiftFormValues = {
  siteId: "",
  startDate: "",
  startTime: "",
  sameDay: true,
  endDate: "",
  endTime: "",
  hasBreak: false,
  breakStart: "",
  breakEnd: "",
  isOpen: false,
  assigneeIds: [],
  notes: "",
};
