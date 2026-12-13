# Contributing to MSR Firestore

Thank you for considering a contribution. Project work is coordinated through this repository's GitHub issues and pull requests. Please do not include personal contact information in contributions.

## Development setup

Use Node.js 22 locally with `.nvmrc`. The package supports Node.js 22, 24, and 26 and requires `npm ci` to install the locked dependencies. The integration-test environment also requires Java 21 or later; it runs the locked Firebase CLI 15.38.1 and Cloud Firestore Emulator 1.22.0.

```bash
npm ci
npm test
npm run test:integration
```

`npm test` runs lint, a clean TypeScript build, type checks for source/tests and public API types, repository-script tests, and both Mocha suites. Unit and integration tests are TypeScript using Mocha 12 and Chai 4. `npm run test:unit` runs the Firestore unit suite; `npm run test:integration` starts the pinned Cloud Firestore Emulator locally, verifies adapter connectivity, runs MSR runner scenarios, and launches a test-only Core CLI application that imports the adapter through its package exports and applies a migration. The emulator command stops the service when it exits. It is configured for Cloud Firestore only on `127.0.0.1:8080` with the demo project ID `demo-msr-firestore-integration`; the tests fail unless that local endpoint is active. The harness removes Google credential and real-project environment variables and uses a temporary Cloud SDK config directory; Firebase CLI supplies demo `GCLOUD_PROJECT` and `FIREBASE_CONFIG` metadata, and the integration test verifies the latter's `projectId` is the demo ID. It does not use production credentials and does not require Firebase login or a Google Cloud project. The test-only CLI verifies Core CLI composition with the library package; MSR Firestore does not ship a standalone CLI or `bin` entry. `firestore.rules` denies client reads and writes; the tests use the privileged server SDK and do not test Firestore Security Rules. You can also run `npm run clean`, `npm run build`, `npm run lint`, `npm run typecheck`, and `npm run test:scripts` separately.

Run `npm run test:coverage` to produce the combined nyc report, including `reports/coverage/lcov.info`, for both Mocha suites against executable adapter source. `npm run test:coverage:strict` applies the local 100% line, function, branch, and statement gate. The pre-commit hook runs typecheck, build, lint, repository-script tests, and the strict coverage command. The host-username fallback is tested through an injected identity provider, so the test does not depend on the workstation account. The type-only `IFirestoreDB` interface is excluded because TypeScript erases it at runtime. GitHub Actions runs the same tests without enforcing the local percentage threshold.

The smoke test checks basic document operations. Runner integration tests verify success, history ordering and idempotent discovery, failed-migration history behavior, and cleanup using unique fixtures. The emulator is in memory and clears its data when it stops. These tests do not validate real IAM, production transaction concurrency, indexes, or every Firestore limit. See the [support matrix](SUPPORT-MATRIX.md) for the emulator limits and adapter boundaries. GitHub Actions runs package checks across Node.js 22, 24, and 26, audits production dependencies, validates PR titles, and runs package checks before tag-triggered npm publishing. The publishing workflow uses npm Trusted Publishing (OIDC); configure that publisher for `.github/workflows/npm-publish.yml` on npm before pushing a release tag. Documentation is maintained as Markdown under `docs/`; no generated site, docs build, or docs CI workflow is configured. Add a docs workflow if a site/build is established later.

See Google's [Cloud Firestore Emulator guide](https://docs.cloud.google.com/firestore/native/docs/emulator) and Firebase's [Local Emulator Suite configuration guide](https://firebase.google.com/docs/emulator-suite/install_and_configure) and [CLI release notes](https://firebase.google.com/support/release-notes/cli) for upstream behavior and version changes.

## Code and tests

- Follow the TypeScript and ESLint configuration in this repository; there is no separate formatting script.
- Add or update unit and isolated emulator integration tests when introducing behavior.
- Keep changes focused and update the documentation affected by a change.

## Issues and pull requests

- Search existing issues before opening a new one. Describe the expected change, context, and acceptance criteria.
- Follow the base branch stated in the issue or confirmed by the maintainer. Ask if the target is unclear.
- Keep each pull request focused. Summarize the change and validation in the description, and include relevant tests and documentation updates.
- Use the title format `#<issue number>: <imperative title>` and link the issue through GitHub's Development relationship.
- Use commit messages in the format `#<issue number>: <imperative title>`, followed by a short explanation of what changed and why.
- Do not add AI attribution or personal contact details to project commits or documentation.

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). For suspected vulnerabilities, follow [SECURITY.md](SECURITY.md); do not publish vulnerability details in an issue or pull request.
