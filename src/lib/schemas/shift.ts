import { z } from "zod";
import { countCharacters, NOTES_MAX, resolveShiftTimes } from "../shift-rules";

// The one definition of a shift's input. The drawer's form validates with it, and
// POST /api/shifts and PUT /api/shifts/:id validate the same body with it.
// Dates and times are London wall-clock values; the rules turn them into instants.

const shiftFields = z.object({
  siteId: z.string().min(1, "Pick a site"),
  startDate: z.string(),
  startTime: z.string(),
  endDate: z.string(),
  endTime: z.string(),
  hasBreak: z.boolean(),
  breakStart: z.string(),
  breakEnd: z.string(),
  isOpen: z.boolean(),
  assigneeIds: z.array(z.string()),
  notes: z.string(),
});

type ShiftFields = z.infer<typeof shiftFields>;

function checkShift(v: ShiftFields, ctx: z.RefinementCtx) {
  const times = resolveShiftTimes(v);
  if (!times.ok) {
    for (const [path, message] of Object.entries(times.errors)) {
      ctx.addIssue({ code: "custom", path: [path], message });
    }
  }

  if (countCharacters(v.notes) > NOTES_MAX) {
    ctx.addIssue({ code: "custom", path: ["notes"], message: `Notes can be up to ${NOTES_MAX} characters` });
  }

  if (v.isOpen && v.assigneeIds.length > 0) {
    ctx.addIssue({ code: "custom", path: ["assigneeIds"], message: "An open shift has nobody assigned" });
  } else if (!v.isOpen && v.assigneeIds.length === 0) {
    ctx.addIssue({
      code: "custom",
      path: ["assigneeIds"],
      message: "Add someone, or mark it as an open shift",
    });
  }
  if (new Set(v.assigneeIds).size !== v.assigneeIds.length) {
    ctx.addIssue({ code: "custom", path: ["assigneeIds"], message: "The same person is added twice" });
  }
}

/** POST /api/shifts and the "New shift" form. */
export const shiftInputSchema = shiftFields.superRefine(checkShift);
export type ShiftInput = z.infer<typeof shiftInputSchema>;

/** PUT /api/shifts/:id: the same fields plus the version that was opened. */
export const shiftUpdateSchema = shiftFields
  .extend({ version: z.number().int().positive() })
  .superRefine(checkShift);
export type ShiftUpdate = z.infer<typeof shiftUpdateSchema>;

export type ShiftField = keyof ShiftFields;
