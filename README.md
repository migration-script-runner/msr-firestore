# MSR: Firestore

A planned Cloud Firestore adapter for Migration Script Runner (MSR).

[💻 GitHub](https://github.com/migration-script-runner/msr-firestore)

## Project goal

MSR Firestore aims to provide an MSR adapter for migration workflows targeting Cloud Firestore. This describes the project’s goal; it does not imply that these capabilities are implemented yet.

## Development status

This repository now has an npm package and a minimal TypeScript build, lint, and toolchain test setup. The adapter API and migration behavior are still planned; no adapter implementation, documentation site, or CI workflows are present yet.

## Development

Use a supported Node.js LTS line (22, 24, or 26). Install dependencies with `npm ci`, then run `npm run build`, `npm run lint`, or `npm test`. The test suite currently checks package metadata and that the configured public entry point builds and loads; it does not test migration behavior.

## License

See the [MIT License with Commons Clause and Attribution Requirements](LICENSE).
