import { z } from "zod";
import { DATE_PATTERN, resolveShiftTimes, TIME_PATTERN } from "@/lib/rules/time";
import { countCharacters } from "@/lib/text";

export const NOTES_MAX = 120;

/**
 * The shift drawer's form, and the body of POST /api/shifts and PUT /api/shifts/:id.
 * Dates are YYYY-MM-DD and times HH:mm, in Europe/London, exactly as the manager
 * typed them. The drawer and the Route Handlers validate with this one schema,
 * so the rules below hold on both sides. The server adds the checks that need
 * the database: the site and people exist, and nobody is double-booked.
 */
export const shiftFormSchema = z
  .object({
    siteId: z.string().min(1, "Pick a site"),
    startDate: z.string().min(1, "Pick a date").regex(DATE_PATTERN, "Pick a date"),
    startTime: z.string().min(1, "Pick a time").regex(TIME_PATTERN, "Pick a time"),
    sameDay: z.boolean(),
    endDate: z.string(),
    endTime: z.string().min(1, "Pick a time").regex(TIME_PATTERN, "Pick a time"),
    hasBreak: z.boolean(),
    breakStart: z.string(),
    breakEnd: z.string(),
    isOpen: z.boolean(),
    assigneeIds: z.array(z.string().min(1)),
    notes: z.string().refine((v) => countCharacters(v) <= NOTES_MAX, `Notes can be up to ${NOTES_MAX} characters`),
    /** Sent when editing, so a save over someone else's edit is refused. */
    version: z.int().positive().optional(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });

    if (!v.sameDay && !DATE_PATTERN.test(v.endDate)) issue("endDate", "Pick a date");
    if (v.hasBreak && !TIME_PATTERN.test(v.breakStart)) issue("breakStart", "Pick a time");
    if (v.hasBreak && !TIME_PATTERN.test(v.breakEnd)) issue("breakEnd", "Pick a time");

    if (v.isOpen && v.assigneeIds.length > 0) issue("assigneeIds", "An open shift has nobody assigned");
    if (!v.isOpen && v.assigneeIds.length === 0) issue("assigneeIds", "Add someone, or tick Open shift");
    if (new Set(v.assigneeIds).size !== v.assigneeIds.length) issue("assigneeIds", "The same person is added twice");

    // The time rules run once every date and time is filled in and well formed.
    if (!hasTimeIssues(ctx.issues)) {
      const resolved = resolveShiftTimes(v);
      if (!resolved.ok) for (const { path, message } of resolved.issues) issue(path, message);
    }
  });

const TIME_PATHS = new Set(["startDate", "startTime", "endDate", "endTime", "breakStart", "breakEnd"]);

function hasTimeIssues(issues: { path?: PropertyKey[] }[]) {
  return issues.some((i) => TIME_PATHS.has(String(i.path?.[0])));
}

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
