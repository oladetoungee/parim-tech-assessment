// One-line Conventional Commits: no body, no footer (so no co-author trailers).
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 72],
    "body-empty": [2, "always"],
    "footer-empty": [2, "always"],
    "trailer-exists": [0],
  },
};

export default config;
