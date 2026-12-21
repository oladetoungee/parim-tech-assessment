const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // One line per commit: no body, no footer, no co-author trailers.
    "body-empty": [2, "always"],
    "footer-empty": [2, "always"],
  },
  // Dependabot writes its own multi-line messages.
  ignores: [(message) => /^Signed-off-by: dependabot\[bot\]/m.test(message)],
};

export default config;
