// Design system guard: every token lives in src/styles/tokens.css and nothing bypasses it.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = "src";
const TOKENS_FILE = join("src", "styles", "tokens.css");
const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";

const rules = [
  {
    message: "raw colour: add a token to src/styles/tokens.css and use it",
    pattern:
      /(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i,
  },
  {
    message: "Tailwind default palette is off: use a token colour",
    pattern: new RegExp(`\\b(?:${PALETTE})-(?:50|[1-9]00|950)\\b`),
  },
  {
    message: "@theme is only allowed in src/styles/tokens.css",
    pattern: /@theme\b/,
  },
];

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path);
    return /\.(tsx?|css)$/.test(entry.name) ? [path] : [];
  });
}

const problems = [];
for (const file of walk(ROOT)) {
  if (relative(".", file) === TOKENS_FILE) continue;
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, index) => {
      for (const rule of rules) {
        if (rule.pattern.test(line)) {
          problems.push(`${file}:${index + 1}  ${rule.message}\n    ${line.trim()}`);
        }
      }
    });
}

if (problems.length > 0) {
  console.error(`Design system guard failed (${problems.length}):\n`);
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Design system guard passed.");
