# Agent Guidance

These instructions apply to this repository. Prefer checked-in files as sources of truth and verify current repository state before relying on a path, command, runtime, or feature.

## Project Overview

MSR Firestore is a Cloud Firestore adapter for Migration Script Runner (MSR). The current library API includes typed configuration, a Firestore database wrapper, schema-history persistence, and a Core migration runner. Do not claim CLI support, whole-migration atomicity, distributed locking, or adapter-managed backup/restore.

Before implementing Core integration, inspect the current MSR Core interfaces and documentation. Do not assume API names or compatibility from memory or from another adapter.

## Repository Map

- `README.md`: project purpose, current development status, and license link.
- `docs/README.md`, `docs/getting-started.md`, `docs/api-reference.md`, and `docs/writing-migrations.md`: hand-maintained Markdown user documentation; no generated docs site or docs build/link-check command is configured.
- `CHANGELOG.md`: traceable release history; do not date or call a version released without release evidence.
- `LICENSE`: the repository's license terms.
- `package.json` and `package-lock.json`: npm package metadata, dependencies, supported scripts, and coverage commands.
- `firebase.json` and `firestore.rules`: local Cloud Firestore Emulator configuration and deny-all client rules used by the integration harness; no Realtime Database emulator is configured.
- `scripts/run-firestore-integration.mjs`: starts the pinned local emulator with a demo project and removes credential-bearing environment variables before invoking tests.
- `scripts/firestore-cli-entry.mjs`: test-only Core CLI composition that refuses to run outside the demo Firestore Emulator environment.
- `test/integration/`: isolated emulator smoke and MSR migration tests; the harness must remain unable to reach production projects or use production credentials.
- `tsconfig.json` and `eslint.config.mjs`: TypeScript build and lint configuration.
- `tsconfig.type-tests.json`: compile-time checks for the public adapter API and Core options type.
- `src/index.ts`: public Firestore config, database, runner, and options exports.
- `src/service/`: Firestore connection, migration history, schema version, and handler implementations.
- `test/unit/` and `test/integration/`: TypeScript Mocha/Chai unit and isolated Cloud Firestore Emulator suites; `test/scripts/` keeps small repository-script checks on Node's built-in test runner.
- `.mocharc.json`, `.mocharc.integration.json`, `.nycrc`, and `.husky/pre-commit`: separate TypeScript Mocha suites, nyc LCOV coverage configuration, and the local strict quality gate; type-only interfaces are excluded from runtime coverage.
- `tsconfig.tests.json` and `tsconfig.type-tests.json`: type checking for TypeScript tests and the public API compile-time tests.
- `.gitignore` and `.npmrc`: generated-file exclusions and lockfile format.
- `.nvmrc`: local Node.js 22 development line; supported LTS lines are recorded in `package.json` and `README.md`.
- `.agents/skills/`: agent procedures copied from another MSR repository; check their scope before applying them here.
- `.github/workflows/`: GitHub Actions for Node.js/Firestore Emulator tests, production dependency audit, pull request title validation, and tag-triggered npm publishing; docs CI remains deferred until a documentation site/build exists.

Re-check the repository before referring to files that are not listed here. Add paths to this map only when those files exist.

## Change Expectations

- Make the smallest change that satisfies the task.
- Check existing implementation and documentation before introducing or renaming APIs.
- Do not claim features, coverage, security, compatibility, or release facts without current evidence.
- Avoid editing generated output or dependency directories.
- Keep public examples aligned with checked-in exports, package metadata, and dependencies when those are added.

## Code, Tests, and Documentation

When implementation or public behavior is added or changed:

1. Update the implementation.
2. Add or update tests for changed behavior and important failure paths.
3. Update documentation that explains the affected user or maintainer workflow.

Use only commands verified in the current repository. Do not assume package scripts, test frameworks, coverage thresholds, documentation builders, or CI checks exist.

### Code quality

- Avoid `any` and unsafe type assertions; use explicit types that match the actual dependencies and interfaces.
- Use `node:` prefixes for Node.js built-in modules.
- Mark fields and values `readonly` when they are not reassigned.
- Keep functions focused and error messages useful.
- Document public APIs in the style established by the codebase when one exists.

### Test standards

- Every test should assert an observable result or interaction.
- Prefer behavior-focused tests and mock only necessary boundaries.
- Check expected error types and useful messages for failure cases.
- Keep integration tests isolated from production services and use only test resources verified in the repository.

### Documentation standards

- Base claims on the current implementation, public types, package scripts, and workflows.
- Check links and commands referenced in changed documentation.
- Do not imply that a documentation site or build process exists until its configuration is present.

## Git and GitHub Workflow

- Work in this repository. Do not move project changes to another checkout unless explicitly requested.
- Run every `gh` command only from this repository root. Before each invocation, confirm that `pwd` matches `git rev-parse --show-toplevel`; never run `gh` from another checkout or directory.
- Never stage, commit, push, create or update pull requests, or mutate issues unless the user explicitly asks.
- Before a requested remote operation, inspect the current branch, working tree, remote state, and applicable local instructions.
- Do not guess issue numbers, branch targets, labels, milestones, package names, or release versions; verify them from current repository or remote state.

## Agent Skills

The `.agents/skills/` directory contains repository-specific procedures for commit workflow, documentation maintenance, GitHub pull requests, release notes, changelogs, and SonarCloud reports. Read the applicable skill before using it and follow any stated prerequisite. SonarCloud reporting is conditional on a maintainer confirming a project integration and identifiers. Do not infer Firestore setup, commands, paths, or product behavior from examples for another adapter.
