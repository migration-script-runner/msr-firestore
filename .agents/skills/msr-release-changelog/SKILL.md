---
name: msr-release-changelog
description: Use when updating MSR Firestore changelog or migration documentation after those files and policies are established.
---

# MSR Firestore changelog and migration guides

Follow [AGENTS.md](../../../AGENTS.md) and verify the current documentation structure before editing. Treat issues, merged PRs, code, package metadata, tags, and published releases as evidence.

## Scope and accuracy

- [Firestore issue #10](https://github.com/migration-script-runner/msr-firestore/issues/10) owns preparing the v1.0.0 user documentation and changelog. Coordinate with that issue and do not create duplicate documentation work.
- This checkout currently has no `CHANGELOG.md`, `docs/` tree, version-migration index, or documentation build command. Do not refer to Firebase pages or assume an upgrade guide is required. Issue #10's scope makes a migration guide conditional on there being pre-release API or users who need upgrade instructions.
- Before editing, verify the target package version, published release state, and merged changes included in the release.
- Summarize only traceable changes. Do not invent dates, breaking changes, compatibility claims, or issue links.
- Maintain the root `CHANGELOG.md` as the release history. Do not describe an unpublished version as published, even when a draft release exists.

## Maintain migration navigation

When documentation navigation and migration guides are introduced, treat their index, guide metadata, and navigation as one structure.

- Follow the checked-in Firestore documentation policy for deciding whether a migration guide is required and what it must cover.
- Add or update the guide and its navigation together. Check titles, relative links, and generated routes.
- Verify examples against current public exports and package/runtime requirements.
- Keep historical guides accurate for their original versions; do not rewrite past API names to current ones.

## Verify

Run `git diff --check` and inspect changed links and navigation. There is no docs build or link-check script yet; use one only if documentation tooling is added and its current package script confirms it. Do not stage, commit, or push unless explicitly requested.
