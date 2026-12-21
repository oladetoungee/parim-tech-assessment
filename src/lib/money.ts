// Money is stored as whole cents and shown in US dollars.

const whole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const exact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});
const compact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** "$880", or "$880.50" when there are cents. */
export function formatMoney(cents: number): string {
  return cents % 100 === 0 ? whole.format(cents / 100) : exact.format(cents / 100);
}

/** "$1,280.00" */
export function formatMoneyExact(cents: number): string {
  return exact.format(cents / 100);
}

/** "$880", "$1.2K" written as "$1.2k", "$16.5k". */
export function formatMoneyCompact(cents: number): string {
  return compact.format(cents / 100).replace(/K$/, "k").replace(/M$/, "m");
}

/** Whole percent of a budget used, e.g. 156. */
export function percentOf(cents: number, budgetCents: number): number {
  if (budgetCents <= 0) return cents > 0 ? 100 : 0;
  return Math.round((cents / budgetCents) * 100);
}
