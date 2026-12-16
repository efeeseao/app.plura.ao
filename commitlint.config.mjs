/** Conventional Commits: `type(scope): subject`, e.g. `feat(auth): add sign-up form`. */
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 100],
    "subject-min-length": [2, "always", 10],
    "scope-case": [2, "always", "kebab-case"],
    "body-leading-blank": [2, "always"],
    "footer-leading-blank": [2, "always"],
  },
};

export default config;
