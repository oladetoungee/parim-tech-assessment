// Design system guard: fails when src/ holds a raw color or a Tailwind arbitrary value.
// Raw values belong in src/styles/tokens.css, the only file this script skips.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const SCAN_DIR = join(ROOT, "src");
const TOKENS_FILE = join("src", "styles", "tokens.css");
const EXTENSIONS = /\.(css|ts|tsx|js|jsx|mjs)$/;
const SKIP = /\.test\.(ts|tsx|mjs)$/;

const RULES = [
  { name: "raw hex color", pattern: /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi },
  {
    name: "raw color function",
    pattern: /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*[\d.+-]/gi,
  },
  // w-[13px], bg-[#fff], text-[var(--x)], grid-cols-[1fr_2fr]
  { name: "arbitrary value", pattern: /[\w:/.-]*[a-z0-9]-\[[^\]\s]+\]/gi },
  // [mask-type:luminance], [&>p]:mt-2, [--gap:4px]
  { name: "arbitrary property or variant", pattern: /(?<=^|[\s"'`:])\[[^\]\s]*[:&@][^\]\s]*\]/g },
];

export function findViolations(text) {
  const violations = [];
  text.split("\n").forEach((line, index) => {
    for (const { name, pattern } of RULES) {
      for (const match of line.matchAll(pattern)) {
        violations.push({ line: index + 1, rule: name, match: match[0] });
      }
    }
  });
  return violations;
}

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

function main() {
  const files = listFiles(SCAN_DIR)
    .map((path) => relative(ROOT, path))
    .filter((path) => EXTENSIONS.test(path) && !SKIP.test(path) && path !== TOKENS_FILE);

  let count = 0;
  for (const file of files) {
    for (const v of findViolations(readFileSync(join(ROOT, file), "utf8"))) {
      console.error(`${file}:${v.line}  ${v.rule}: ${v.match}`);
      count += 1;
    }
  }

  if (count > 0) {
    console.error(`\n${count} design token violation(s). Use a token from ${TOKENS_FILE}.`);
    process.exit(1);
  }
  console.log(`check:tokens passed (${files.length} files).`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
