---
name: msr-commit-workflow
description: Use when preparing or creating a Git commit in MSR Firestore. Covers author identity, scoped staging, commit messages, and repository checks.
---

# MSR Firestore commit workflow

Follow the current `AGENTS.md` and `.husky/pre-commit` when they provide more specific or newer instructions.

## Before staging

- Confirm the repository and branch. Review `git status`, staged and unstaged diffs, and recent commit messages.
- Check `git config user.name` and `git config user.email`. Confirm they match the intended GitHub identity and recent repository commits. If unclear or mismatched, stop; do not silently change Git configuration.
- Stage only files covered by the user's request. Use `git add -A` only when asked to commit all changes. Preserve unrelated work and inspect the staged diff.
- Commit only after explicit user authorization. A commit request does not authorize push, PR creation, release publication, or issue closure.

## Commit message

Use:

```text
#<issue number>: <concise imperative title>

<body explaining what changed and why>
```

Determine the issue number from the current task or explicit context. Do not guess it. Do not add AI attribution or `Co-Authored-By` lines.

## Validate and finish

- Inspect the staged file list and run `git diff --cached --check`.
- Read `.husky/pre-commit`; let the hook run and fix failures instead of bypassing it.
- The current `.husky/pre-commit` runs `npm run typecheck`, `npm run build`, `npm run lint`, `npm run test:scripts`, and `npm run test:coverage:strict`. The strict coverage command runs both unit and isolated Firestore Emulator integration suites and requires 100% statements, branches, functions, and lines locally. Let the hook run; do not bypass it.
- `npm test` runs lint, a clean TypeScript build, type checks, repository-script tests, unit tests, and isolated Cloud Firestore Emulator integration tests. `npm run test:coverage` produces combined unit and Emulator LCOV. GitHub Actions tests Node.js 22, 24, and 26; do not claim a local runtime is supported unless it is in `package.json`'s engine range.
- This repository has no documentation site or docs build/link-check script as of this checkout. Do not expect Bundler or Jekyll; use `git diff --check` and verify changed Markdown links and commands directly. Recheck the repository when the docs work in [issue #10](https://github.com/migration-script-runner/msr-firestore/issues/10) lands.
- After committing, verify the commit message and author and inspect `git status`. Report the commit hash and worktree state. Do not push unless separately authorized.
