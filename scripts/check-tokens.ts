/**
 * Design system guard: every color and arbitrary value must come from src/style/token.css.
 * Fails on raw colors (hex, rgb(), oklch()...), black/white/transparent, Tailwind's default
 * palette and arbitrary values (w-[13px], bg-(--x), [mask:none]). Links, ids and CSS id
 * selectors are not flagged. Run with: pnpm check:tokens
 */
import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";

export type Violation = { line: number; column: number; rule: string; match: string };

const ROOT = "src";
const ALLOWED_FILES = new Set(["src/style/token.css"]);
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".css"]);

const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";

type Rule = { name: string; pattern: RegExp; cssValuesOnly?: boolean; cssOnly?: boolean };

const RULES: Rule[] = [
  { name: "raw hex color", pattern: /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi },
  { name: "raw color function", pattern: /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi },
  { name: "raw color function", pattern: /\bcolor\(/gi, cssOnly: true },
  { name: "black/white/transparent utility", pattern: /\b[a-z][\w-]*-(?:black|white|transparent)(?:\/[\w.]+)?(?![\w-])/g },
  { name: "black/white/transparent value", pattern: /["'`](?:black|white|transparent)["'`]/g },
  { name: "black/white/transparent value", pattern: /\b(?:black|white|transparent)\b/g, cssValuesOnly: true },
  { name: "default Tailwind palette", pattern: new RegExp(`\\b[a-z][\\w-]*-(?:${PALETTE})-\\d{2,3}\\b`, "g") },
  // Arbitrary variants such as data-[state=open]: are allowed (Radix needs them); arbitrary values are not.
  // A trailing /name: is a named group or peer variant (group-data-[state=open]/tabs:), not a value.
  { name: "arbitrary value", pattern: /[\w-]+-\[[^\]\s]+\](?!\/[\w-]+:)(?:\/[\w.[\]]+)?(?!:)(?![\w\]-])/g },
  { name: "arbitrary value", pattern: /[\w-]+-\(--[\w-]+\)(?!:)/g },
  { name: "arbitrary value", pattern: /[\w-]+\/\[[^\]\s]+\](?!:)/g },
  { name: "arbitrary property", pattern: /(?<![\w\]-])\[[a-z-]+:[^\]\s]+\](?!:)/g },
];

/** Replaces a match with spaces of the same length so line/column positions survive. */
function blank(source: string, pattern: RegExp) {
  return source.replace(pattern, (m) => m.replace(/[^\n]/g, " "));
}

function maskIgnored(source: string, isCss: boolean) {
  let out = source;
  out = blank(out, /\/\*[\s\S]*?\*\//g);
  out = blank(out, /(^|[^:"'`\w])\/\/.*$/gm);
  out = blank(out, /\b(?:https?|mailto|tel):[^\s"'`)]+/g);
  out = blank(out, /\burl\([^)]*\)/g);
  out = blank(out, /\b(?:href|id|to|htmlFor|for|aria-[a-z]+)\s*=\s*(?:"[^"]*"|'[^']*'|\{\s*["'`][^"'`]*["'`]\s*\})/g);
  out = blank(out, /\b(?:href|id|to)\s*:\s*["'`][^"'`]*["'`]/g);
  out = blank(out, /\b(?:querySelector(?:All)?|closest|matches)\(\s*["'`][^"'`]*["'`]/g);
  if (isCss) {
    // Selectors (everything before a "{") can hold #ids; only declaration values matter.
    out = out.replace(/(^|[;{}])([^;{}]*)(?=\{)/g, (_m, lead: string, selector: string) => lead + selector.replace(/[^\n]/g, " "));
  }
  return out;
}

function cssValueRanges(source: string) {
  const ranges: Array<[number, number]> = [];
  for (const m of source.matchAll(/[\w-]+\s*:\s*([^;{}]+)(?=[;}])/g)) {
    const start = (m.index ?? 0) + m[0].length - (m[1]?.length ?? 0);
    ranges.push([start, start + (m[1]?.length ?? 0)]);
  }
  return ranges;
}

function position(source: string, index: number) {
  const before = source.slice(0, index);
  const line = before.split("\n").length;
  return { line, column: index - before.lastIndexOf("\n") };
}

export function findViolations(path: string, source: string): Violation[] {
  const isCss = extname(path) === ".css";
  const masked = maskIgnored(source, isCss);
  const valueRanges = isCss ? cssValueRanges(masked) : [];
  const seen = new Set<string>();
  const violations: Violation[] = [];

  for (const rule of RULES) {
    if (rule.cssOnly && !isCss) continue;
    if (rule.cssValuesOnly && !isCss) continue;
    for (const m of masked.matchAll(rule.pattern)) {
      const index = m.index ?? 0;
      if (rule.cssValuesOnly && !valueRanges.some(([s, e]) => index >= s && index < e)) continue;
      const key = `${index}:${m[0]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      violations.push({ ...position(source, index), rule: rule.name, match: m[0] });
    }
  }
  return violations.sort((a, b) => a.line - b.line || a.column - b.column);
}

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(path);
    return EXTENSIONS.has(extname(entry.name)) ? [path] : [];
  });
}

function main() {
  let count = 0;
  for (const file of listFiles(ROOT)) {
    const path = relative(process.cwd(), file);
    if (ALLOWED_FILES.has(path)) continue;
    for (const v of findViolations(path, readFileSync(file, "utf8"))) {
      count++;
      console.error(`${path}:${v.line}:${v.column}  ${v.rule}  ${v.match}`);
    }
  }
  if (count > 0) {
    console.error(`\n${count} design token violation(s). Add or use a token in src/style/token.css.`);
    process.exit(1);
  }
  console.log("Design tokens OK.");
}

if (import.meta.main) main();
