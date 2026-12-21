// Design-system guard: colours and arbitrary values only come from src/style/token.css.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const TOKEN_FILE = "src/style/token.css";
const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|mauve|olive|mist|taupe";

const RULES = [
  {
    name: "raw hex colour",
    // Not part of an entity (&#123;), a path (/a#b) or a longer id (#cafe-menu).
    test: (line, css) =>
      (css ? declarations(line) : line).match(
        /(?<=^|[\s"'`:(,[])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?=$|[\s"'`;,)\]!])/gi,
      ),
  },
  {
    name: "raw colour function",
    test: (line) => line.match(/(?<![\w.$-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/g),
  },
  {
    name: "Tailwind palette colour",
    test: (line) => line.match(new RegExp(`\\b(?:[a-z]+-)+(?:${PALETTE})-\\d{2,3}\\b`, "g")),
  },
  {
    name: "black, white or transparent",
    test: (line, css) =>
      line.match(/\b[a-z]+-(?:black|white|transparent)\b/g) ??
      (css
        ? declarations(line).match(/\b(?:black|white|transparent)\b/g)
        : line.match(/["'`](?:black|white|transparent)["'`]/g)),
  },
  {
    name: "arbitrary value",
    // w-[10px], bg-[#fff], [mask-type:alpha]; variants like data-[state=open]: are fine.
    test: (line) =>
      line.match(/\b[a-z][\w-]*-\[[^\]\s]+\](?!:)|(?<=["'`\s])\[[a-z-]+:[^\]\s]+\](?!:)/g),
  },
  {
    name: "token outside token.css",
    test: (line, css) => (css ? line.match(/@theme\b|(?<![\w-])--[\w-]+\s*:/g) : null),
  },
];

// CSS declaration values only, so selectors like #main are never read as colours.
function declarations(line) {
  return (line.match(/:[^;{}]*[;}]/g) ?? []).join(" ");
}

// Blank out comments, links and ids before checking, keeping columns intact.
function clean(line) {
  const blank = (m) => " ".repeat(m.length);
  return line
    .replace(/\/\*.*?\*\//g, blank)
    .replace(/^\s*\*.*$/, blank)
    .replace(/\b(?:https?|mailto):\S*/g, blank)
    .replace(/(?<=^|\s)\/\/.*$/, blank)
    .replace(/\burl\([^)]*\)/g, blank)
    .replace(/\b(?:href|id|htmlFor|to|src|xlinkHref|aria-[a-z]+)=(?:"[^"]*"|'[^']*'|\{[^}]*\})/g, blank);
}

export function findViolations(source, file = "file.tsx") {
  const css = file.endsWith(".css");
  const found = [];
  source.split("\n").forEach((raw, i) => {
    const line = clean(raw);
    for (const rule of RULES) {
      for (const match of rule.test(line, css) ?? []) {
        found.push({ file, line: i + 1, rule: rule.name, match: match.trim() });
      }
    }
  });
  return found;
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (/\.(tsx?|css)$/.test(entry.name)) yield path;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const violations = [];
  for (const path of walk("src")) {
    const file = relative(".", path);
    if (file !== TOKEN_FILE) violations.push(...findViolations(readFileSync(path, "utf8"), file));
  }
  for (const v of violations) console.error(`${v.file}:${v.line}  ${v.rule}: ${v.match}`);
  if (violations.length) {
    console.error(`\n${violations.length} design-system violation(s). Use tokens from ${TOKEN_FILE}.`);
    process.exit(1);
  }
  console.log("Tokens check passed.");
}
