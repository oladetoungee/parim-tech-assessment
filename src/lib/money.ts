export const MAX_AMOUNT_CENTS = 100_000_000; // €1,000,000.00

const AMOUNT_PATTERN = /^(\d{1,7})(?:[.,](\d{1,2}))?$/;

/** "48.60", "48,60" or " 48 " to whole cents. Returns null for anything that isn't a plain amount. */
export function parseAmountToCents(input: string): number | null {
  const match = AMOUNT_PATTERN.exec(input.trim());
  if (!match) return null;
  const euros = Number(match[1]);
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  return euros * 100 + cents;
}

/** Cents to the form's text value, e.g. 4860 to "48.60". */
export function centsToAmountInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

const eur = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const eurCompact = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatEur(cents: number): string {
  return eur.format(cents / 100);
}

/** Short form for chart axes: €1.2K. */
export function formatEurCompact(cents: number): string {
  return eurCompact.format(cents / 100);
}
