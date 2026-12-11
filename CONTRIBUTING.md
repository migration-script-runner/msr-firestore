# Contributing to MSR Firestore

Thank you for considering a contribution. Project work is coordinated through this repository's GitHub issues and pull requests. Please do not include personal contact information in contributions.

## Development setup

Use Node.js 22 locally with `.nvmrc`. The package supports Node.js 22, 24, and 26 and requires `npm ci` to install the locked dependencies. The integration-test environment also requires Java 21 or later; it runs the locked Firebase CLI 15.38.1 and Cloud Firestore Emulator 1.22.0.

```bash
npm ci
npm test
npm run test:integration
```

`npm test` runs lint, a clean TypeScript build, the compile-time public type check, and the package/toolchain tests. `npm run test:integration` starts the pinned Cloud Firestore Emulator locally, runs its smoke test, and stops the emulator when the command exits. The emulator is configured for Cloud Firestore only on `127.0.0.1:8080` with the demo project ID `demo-msr-firestore-integration`; the test fails before creating a client if the SDK endpoint differs. The harness removes Google credential/project environment variables and uses a temporary Cloud SDK config directory, so it does not use production credentials. It does not require Firebase login or a Google Cloud project. `firestore.rules` denies client reads and writes; the smoke test uses the privileged server SDK and does not test Firestore Security Rules. You can also run `npm run clean`, `npm run build`, and `npm run lint` separately.

The smoke test creates a unique fixture document, verifies that it can be read back, and deletes it in teardown. The emulator is in memory and clears its data when it stops. This verifies connectivity and basic document operations only; it does not test MSR migration behavior, real IAM, production concurrency, indexes, or every Firestore limit. See the [support matrix](SUPPORT-MATRIX.md) for those emulator limits. GitHub Actions runs the package checks across Node.js 22, 24, and 26, audits production dependencies, validates PR titles, and runs package checks before tag-triggered npm publishing. The publishing workflow uses npm Trusted Publishing (OIDC); configure that publisher for `.github/workflows/npm-publish.yml` on npm before pushing a release tag. A documentation site/build is not present yet; its workflow is deferred until issue #10.

See Google's [Cloud Firestore Emulator guide](https://docs.cloud.google.com/firestore/native/docs/emulator) and Firebase's [Local Emulator Suite configuration guide](https://firebase.google.com/docs/emulator-suite/install_and_configure) and [CLI release notes](https://firebase.google.com/support/release-notes/cli) for upstream behavior and version changes.

## Code and tests

- Follow the TypeScript and ESLint configuration in this repository; there is no separate formatting script.
- Add or update tests when introducing behavior. The current package/toolchain tests do not verify Firestore migration behavior.
- Keep changes focused and update the documentation affected by a change.

## Issues and pull requests

- Search existing issues before opening a new one. Describe the expected change, context, and acceptance criteria.
- Follow the base branch stated in the issue or confirmed by the maintainer. Ask if the target is unclear.
- Keep each pull request focused. Summarize the change and validation in the description, and include relevant tests and documentation updates.
- Use the title format `#<issue number>: <imperative title>` and link the issue through GitHub's Development relationship.
- Use commit messages in the format `#<issue number>: <imperative title>`, followed by a short explanation of what changed and why.
- Do not add AI attribution or personal contact details to project commits or documentation.

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). For suspected vulnerabilities, follow [SECURITY.md](SECURITY.md); do not publish vulnerability details in an issue or pull request.
