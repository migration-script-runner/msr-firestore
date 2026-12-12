---
name: msr-docs-maintenance
description: Use when changing MSR Firestore user or contributor documentation and coordinating README, support-boundary, and future docs/changelog work.
---

# MSR Firestore documentation maintenance

Use this skill to locate the right documentation, keep it aligned with the repository, and verify it with tooling that exists in the checkout. Follow [AGENTS.md](../../../AGENTS.md) and make only the documentation changes relevant to the request.

## Documentation map

- `README.md` is the current user-facing landing page for the Cloud Firestore adapter, its supported migration path, limitations, and verified setup commands.
- `SUPPORT-MATRIX.md` records the evidence-backed v1.0.0 product boundaries. Keep it aligned with actual code, tests, and owner-confirmed scope; distinguish supported behavior from deferred and unsupported behavior.
- `AGENTS.md` is repository-maintainer guidance, not product documentation. Update it only when repository procedures or the repository map change.
- There is currently no `docs/` tree, documentation site, `CHANGELOG.md`, or docs build/link-check script. [Issue #10](https://github.com/migration-script-runner/msr-firestore/issues/10) owns preparing v1.0.0 user documentation and the changelog. Do not invent Jekyll pages, navigation, or a `docs:build` command. Once that work lands, inspect its actual structure and package scripts before applying site-specific procedures.
- `.github/workflows/` currently defines Node.js/Firestore Emulator tests, production dependency auditing, PR title validation, and tag-triggered npm publishing. There is no docs workflow because a docs site has not been established. Avoid describing internal repository maintenance as a product feature unless requested.

## Choose the affected pages

First identify the user or maintainer action changed, then follow it to the page that explains that action. Examples:

- Credential or connection behavior: check README examples and the isolated Emulator setup; clearly separate Emulator configuration from real Google Cloud authentication.
- Public API or migration behavior: check exported TypeScript declarations, source JSDoc, README examples, and `SUPPORT-MATRIX.md`.
- CI workflow changes: update contributor-facing documentation only if it exists and describes the changed workflow; do not create a site as an incidental CI change.
- Release preparation: reconcile README, `CHANGELOG.md`, and any migration guide only after their paths and policies are established. Verify release scope from merged PRs and package metadata.

Do not edit every page in the map by default. Preserve accurate content and update only pages whose instructions or links are affected.

## Verify content and navigation

- Check implementation, public types, package scripts, workflow triggers, merged PRs, and issue scope before making claims.
- Keep examples executable in principle: initialize required variables, use current exports and option names, and match the documented configuration precedence.
- Use only documentation structure and link conventions present in the checkout. Verify Markdown links, commands, and package exports in the affected files.
- For release and migration text, use [CHANGELOG and migration guides](../msr-release-changelog/SKILL.md). For a GitHub draft release, use [GitHub Release notes](../msr-github-release-notes/SKILL.md); changing a draft does not authorize publishing it or creating a tag.
- For documentation-only changes, run `git diff --check` and manually verify changed links and commands; no docs build/link-check command currently exists. Run code checks when implementation or test behavior also changes or when requested.
