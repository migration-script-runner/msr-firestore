# MSR: Firestore

A planned Cloud Firestore adapter for Migration Script Runner (MSR).

[💻 GitHub](https://github.com/migration-script-runner/msr-firestore)

## Project goal

MSR Firestore aims to provide an MSR adapter for migration workflows targeting Cloud Firestore. This describes the project’s goal; it does not imply that these capabilities are implemented yet.

## Development status

This repository currently provides an npm package/toolchain and the generic `FirestoreRunnerOptions` type alias to MSR Core's runner options. It is not yet a functional Firestore adapter: connection, migration, and runtime APIs remain planned for issue #7. GitHub Actions checks the package/toolchain on Node.js 22, 24, and 26 using the isolated Cloud Firestore Emulator; a documentation site/build remains planned for issue #10.

## Development

Use `.nvmrc` for the local Node.js 22 line; supported LTS lines are 22, 24, and 26. Install dependencies with `npm ci`, then run `npm run clean`, `npm run build`, `npm run lint`, `npm test`, or `npm run test:integration`. The integration command runs a connection and document lifecycle smoke test against an isolated local Cloud Firestore Emulator; it does not test adapter migration behavior.

## Project policies

- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)

## License

See the [MIT License with Commons Clause and Attribution Requirements](LICENSE).
