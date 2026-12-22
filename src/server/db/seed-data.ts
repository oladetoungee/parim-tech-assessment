/*
 * Demo data for step 1, shaped exactly like the API responses. It covers both members over the
 * last 4 months relative to today, so the screens are never empty. Step 2 replaces it with a seed.
 */
import { addMonths, daysInMonth, monthOf, todayLocal } from "@/lib/dates";
import { CATEGORY_IDS, type Expense, type Member } from "@/lib/schemas/expense";

export const MEMBERS: Member[] = [
  { id: "alex", name: "Alex" },
  { id: "sam", name: "Sam" },
];

const NOTES: Record<(typeof CATEGORY_IDS)[number], string[]> = {
  groceries: ["Weekly shop", "Farmers market", "Bakery", "Supermarket top-up"],
  transport: ["Monthly bus pass", "Fuel", "Taxi home", "Train tickets"],
  housing: ["Rent", "Electricity bill", "Internet", "Home insurance"],
  dining: ["Dinner out", "Coffee", "Lunch with friends", "Takeaway pizza"],
  health: ["Pharmacy", "Dentist", "Gym membership"],
  entertainment: ["Cinema", "Concert tickets", "Streaming"],
  other: ["Birthday gift", "Haircut", ""],
};

/** Small deterministic PRNG so the demo looks the same on every load. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function buildFixtures(today = todayLocal()): Expense[] {
  const rand = rng(42);
  const thisMonth = monthOf(today);
  const out: Expense[] = [];
  for (let back = 3; back >= 0; back--) {
    const month = addMonths(thisMonth, -back);
    const lastDay = back === 0 ? Number(today.slice(8, 10)) : daysInMonth(month);
    // Rent on the 1st, then a handful of everyday expenses.
    out.push(make(month, 1, "housing", back % 2 === 0 ? "alex" : "sam", 125000, "Rent"));
    const count = 14 + Math.floor(rand() * 8);
    for (let i = 0; i < count; i++) {
      const category = CATEGORY_IDS[Math.floor(rand() * CATEGORY_IDS.length)]!;
      if (category === "housing" && rand() < 0.7) continue;
      const day = 1 + Math.floor(rand() * lastDay);
      const notes = NOTES[category];
      const note = notes[Math.floor(rand() * notes.length)]!;
      const amount = Math.round((category === "housing" ? 4000 + rand() * 12000 : 300 + rand() * 9000) / 5) * 5;
      out.push(make(month, day, category, rand() < 0.5 ? "alex" : "sam", amount, note));
    }
  }
  return out;

  function make(month: string, day: number, category: Expense["category"], memberId: string, amountCents: number, note: string): Expense {
    const n = out.length + 1;
    const date = `${month}-${String(day).padStart(2, "0")}`;
    const ts = Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, day, 9) + n * 60_000;
    return {
      id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
      amountCents,
      date,
      category,
      memberId,
      description: note || null,
      version: 1,
      createdAt: ts,
      updatedAt: ts,
    };
  }
}
