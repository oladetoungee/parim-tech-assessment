// One short Conventional Commits line per commit: no body, no footer, no co-author lines.
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "body-empty": [2, "always"],
    "footer-empty": [2, "always"],
  },
  // Dependabot writes its own commit bodies.
  ignores: [(message) => message.includes("Signed-off-by: dependabot[bot]")],
};

export default config;
