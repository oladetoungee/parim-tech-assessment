import type { CategoryKey } from "./types";

type Category = {
  key: CategoryKey;
  label: string;
  hoursPerDay: number;
  time: string | null;
  kind: "work" | "time-off";
  /** Static class names so Tailwind can see them. */
  className: { text: string; dot: string; bar: string };
};

export const CATEGORIES: Category[] = [
  {
    key: "full-day",
    label: "Full day",
    hoursPerDay: 8,
    time: "9:00 – 17:00",
    kind: "work",
    className: { text: "text-full-day", dot: "bg-full-day", bar: "bg-full-day/10 border-full-day/50" },
  },
  {
    key: "morning",
    label: "Morning",
    hoursPerDay: 4,
    time: "8:00 – 12:00",
    kind: "work",
    className: { text: "text-morning", dot: "bg-morning", bar: "bg-morning/10 border-morning/50" },
  },
  {
    key: "evening",
    label: "Evening",
    hoursPerDay: 4,
    time: "16:00 – 20:00",
    kind: "work",
    className: { text: "text-evening", dot: "bg-evening", bar: "bg-evening/10 border-evening/50" },
  },
  {
    key: "remote",
    label: "Remote",
    hoursPerDay: 8,
    time: null,
    kind: "work",
    className: { text: "text-remote", dot: "bg-remote", bar: "bg-remote/10 border-remote/50" },
  },
  {
    key: "vacation",
    label: "Vacation",
    hoursPerDay: 0,
    time: null,
    kind: "time-off",
    className: { text: "text-vacation", dot: "bg-vacation", bar: "bg-vacation/10 border-vacation/50" },
  },
];

export const CATEGORY_KEYS = CATEGORIES.map((category) => category.key);

export function getCategory(key: CategoryKey) {
  return CATEGORIES.find((category) => category.key === key) ?? CATEGORIES[0];
}
