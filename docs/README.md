# MSR Firestore documentation

These Markdown guides describe the Cloud Firestore adapter's current library API. This project does not provide a generated documentation site or a docs build command.

No version-upgrade guide is included because the repository has no earlier GitHub release or version tag. Check package history and user needs before adding one.

## User guides

- [Getting started](getting-started.md): runtime, package availability, credentials, and an initialized runner.
- [Writing migrations](writing-migrations.md): supported migration files, Firestore operations, history, transactions, and execution limits.
- [API reference](api-reference.md): the package's exported runtime classes and public types.
- [Support matrix](../SUPPORT-MATRIX.md): tested runtime lines and supported, deferred, and unsupported behavior.

## CLI

There is no Firestore CLI user guide because this package does not export a CLI or define a `bin` command. The repository's test-only CLI composition is an integration test, not a supported user interface.

## Project policies

- [Contributing](../CONTRIBUTING.md)
- [Security policy](../SECURITY.md)
- [Code of Conduct](../CODE_OF_CONDUCT.md)
- [Changelog](../CHANGELOG.md)
