// One-line Conventional Commits, e.g. "feat: create shift drawer". No body, no trailers.
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 72],
    "subject-case": [2, "always", "lower-case"],
    "body-empty": [2, "always"],
    "footer-empty": [2, "always"],
  },
  // Dependabot writes multi-line messages it controls.
  ignores: [(message) => message.includes("dependabot[bot]")],
};

export default config;
