// Commits are one short Conventional Commits sentence: `type: what changed`.
// No body and no footer, which also keeps tool signatures out of the history.
/** @type {import("@commitlint/types").UserConfig} */
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 72],
    "body-empty": [2, "always"],
    "footer-empty": [2, "always"],
  },
};

export default config;
