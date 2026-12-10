# Contributing to MSR Firestore

Thank you for considering a contribution. Project work is coordinated through this repository's GitHub issues and pull requests. Please do not include personal contact information in contributions.

## Development setup

Use Node.js 22 locally with `.nvmrc`. The package supports Node.js 22, 24, and 26 and requires `npm ci` to install the locked dependencies.

```bash
npm ci
npm test
```

`npm test` runs lint, a clean TypeScript build, the compile-time public type check, and the current package/toolchain tests. You can also run `npm run clean`, `npm run build`, and `npm run lint` separately.

The repository does not yet have a Cloud Firestore integration-test environment, a separate integration-test command, a documentation site/build, or CI workflows. Do not run tests against production Firestore or use production credentials for development. Isolated integration-test setup is tracked in issue [#5](https://github.com/migration-script-runner/msr-firestore/issues/5).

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
