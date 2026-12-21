#!/usr/bin/env node
// Design system guard. Every colour and theme value comes from src/styles/tokens.css.
// Fails on raw colours, Tailwind's black/white/transparent, arbitrary values and
// stray @theme blocks anywhere else in src/. Links (#anchor, URLs) and ID selectors
// are not colours and are not flagged.
import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const TOKENS_FILE = "src/styles/tokens.css";
const SCANNED = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mdx", ".css"]);

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
const COLOR_FN =
  /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|(?<![\w-])color\(\s*(?:srgb|srgb-linear|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz|xyz-d50|xyz-d65)\b/g;
// A utility ending in black, white or transparent: bg-white, hover:text-black/50, !border-transparent
const KEYWORD_UTILITY =
  /(?<![\w-])(?:[\w-]+:)*!?-?[a-z]+(?:-[a-z]+)*-(?:black|white|transparent)(?:\/[\w.%]+)?!?(?![\w-])/g;
// Arbitrary values: w-[13px], bg-[#fff], bg-(--brand). Arbitrary variants such as
// data-[state=open]: are allowed because they select, they do not set a value.
const ARBITRARY_VALUE = /(?<![\w-])(?:[\w-]+:)*!?-?[a-z][\w-]*-(?:\[[^\]\s]+\]|\(--[\w-]+\))(?!:)/g;
// Arbitrary properties: [mask-type:luminance]
const ARBITRARY_PROPERTY = /(?<![\w[-])\[[a-z][a-z-]*:[^\]\s]+\](?!:)/g;
const THEME = /@theme\b/g;

// Contexts where "#abc" is a link, a fragment or an ID, not a colour.
const LINK_BEFORE =
  /(?:\b(?:href|to|src|action|id|htmlFor|for|xlinkHref|xlink:href|aria-[a-z]+)\s*[=:]\s*\{?\s*["'`]|\burl\(\s*["']?|querySelector(?:All)?\(\s*["'`]|getElementById\(\s*["'`]|[\w/.?&%-])$/;

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function blankComments(text, isCss) {
  const keep = (m) => m.replace(/[^\n]/g, " ");
  let out = text.replace(/\/\*[\s\S]*?\*\//g, keep);
  if (!isCss) out = out.replace(/(^|[^:"'`\\])\/\/[^\n]*/g, (m, p) => p + keep(m.slice(p.length)));
  return out;
}

// In CSS only declaration values can hold colours; selectors (#id, .a:hover) are blanked.
function cssValuesOnly(text) {
  let out = "";
  let buf = "";
  const flush = (isSelector) => {
    if (isSelector) out += buf.replace(/[^\n]/g, " ");
    else {
      const colon = buf.indexOf(":");
      const prop = buf.trimStart();
      const isAtRule = prop.startsWith("@");
      out += colon === -1 || isAtRule ? buf : buf.slice(0, colon).replace(/[^\n]/g, " ") + buf.slice(colon);
    }
    buf = "";
  };
  for (const ch of text) {
    if (ch === "{") {
      // @theme, @media and friends keep their prelude so @theme is still caught.
      const isAtRule = buf.trimStart().startsWith("@");
      flush(!isAtRule);
      out += ch;
    } else if (ch === ";" || ch === "}") {
      flush(false);
      out += ch;
    } else buf += ch;
  }
  return out + buf;
}

export function findViolations(source, file) {
  const isCss = extname(file) === ".css";
  const ignoredLines = new Set();
  source.split("\n").forEach((l, i) => {
    if (l.includes("check-tokens-ignore")) ignoredLines.add(i + 1);
  });

  let text = blankComments(source, isCss);
  const themeText = text;
  if (isCss) text = cssValuesOnly(text);

  const found = [];
  const add = (index, rule, match, base = text) => {
    const line = lineOf(base, index);
    if (!ignoredLines.has(line)) found.push({ file, line, rule, match });
  };

  for (const m of text.matchAll(HEX)) {
    if (LINK_BEFORE.test(text.slice(Math.max(0, m.index - 60), m.index))) continue;
    // Private class members (#add = 1, #add(), this.#add;) are not colours.
    if (!isCss && /^\s*[=(;]/.test(text.slice(m.index + m[0].length))) continue;
    add(m.index, "raw colour", m[0]);
  }
  for (const m of text.matchAll(COLOR_FN)) add(m.index, "raw colour", m[0]);

  const classText = isCss
    ? // In CSS, utilities only appear after @apply.
      [...text.matchAll(/@apply\s+([^;}]+)/g)].map((m) => ({ index: m.index, body: m[0] }))
    : [{ index: 0, body: text }];
  for (const { index, body } of classText) {
    for (const m of body.matchAll(KEYWORD_UTILITY)) add(index + m.index, "black, white or transparent", m[0]);
    for (const m of body.matchAll(ARBITRARY_VALUE)) add(index + m.index, "arbitrary value", m[0]);
    for (const m of body.matchAll(ARBITRARY_PROPERTY)) add(index + m.index, "arbitrary value", m[0]);
  }

  if (isCss) for (const m of themeText.matchAll(THEME)) add(m.index, "@theme outside tokens.css", m[0], themeText);

  return found.sort((a, b) => a.line - b.line);
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (SCANNED.has(extname(entry.name))) yield path;
  }
}

function main() {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const violations = [];
  for (const path of walk(join(root, "src"))) {
    const file = relative(root, path).split(sep).join("/");
    if (file === TOKENS_FILE) continue;
    violations.push(...findViolations(readFileSync(path, "utf8"), file));
  }

  if (violations.length === 0) {
    console.log("check:tokens passed: every colour comes from src/styles/tokens.css.");
    return;
  }
  for (const v of violations) console.error(`${v.file}:${v.line}  ${v.rule}: ${v.match}`);
  console.error(`\n${violations.length} design token violation(s). Use a token from ${TOKENS_FILE}, or add one there.`);
  process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
