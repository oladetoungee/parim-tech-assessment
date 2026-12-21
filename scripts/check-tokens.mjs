// Design-system guard. Raw values live only in src/styles/tokens.css.
// Everywhere else in src/ this fails on: raw colours, Tailwind palette classes,
// arbitrary values like p-[13px], pixel units, and inline style props.
import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

export const TOKEN_FILE = "src/styles/tokens.css";
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".css"]);

const PALETTES =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const COLOUR_UTILITIES =
  "bg|text|border|border-[trblxyse]|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|placeholder|caret|accent|shadow|inset-shadow|inset-ring";

export const RULES = [
  { name: "raw hex colour", pattern: /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g },
  { name: "raw colour function", pattern: /\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color-mix|color)\(/g },
  {
    name: "Tailwind palette class",
    pattern: new RegExp(`(?<![\\w-])(?:${COLOUR_UTILITIES})-(?:(?:${PALETTES})-\\d{2,3}|black|white)\\b`, "g"),
  },
  { name: "arbitrary value", pattern: /(?<![\w-])-?[a-z][\w:/-]*-\[[^\]\s]+\]/g },
  { name: "arbitrary property", pattern: /(?<![\w\])])\[[a-z-]+:[^\]\s]+\]/g },
  { name: "pixel value", pattern: /(?<![\w-])\d*\.?\d+px\b/g },
  { name: "inline style", pattern: /\bstyle=\{/g },
];

/** Returns the problems found in one file's text. */
export function checkSource(text) {
  const problems = [];
  text.split("\n").forEach((line, i) => {
    for (const rule of RULES) {
      for (const match of line.matchAll(rule.pattern)) {
        problems.push({ line: i + 1, column: match.index + 1, rule: rule.name, value: match[0] });
      }
    }
  });
  return problems;
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (EXTENSIONS.has(extname(entry.name))) yield path;
  }
}

function main() {
  const root = process.cwd();
  const problems = [];

  for (const file of walk(join(root, "src"))) {
    const rel = relative(root, file).split(sep).join("/");
    if (rel === TOKEN_FILE) continue;
    for (const p of checkSource(readFileSync(file, "utf8"))) {
      problems.push(`${rel}:${p.line}:${p.column}  ${p.rule}: ${p.value}`);
    }
  }

  if (problems.length > 0) {
    console.error(`Design-system guard found ${problems.length} problem(s).`);
    console.error(`Use a token from ${TOKEN_FILE}. If the token does not exist yet, add it there first.\n`);
    console.error(problems.join("\n"));
    process.exit(1);
  }

  console.log(`Design-system guard passed: no raw values outside ${TOKEN_FILE}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
