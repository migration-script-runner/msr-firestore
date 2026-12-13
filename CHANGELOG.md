# Changelog

All notable changes to MSR Firestore are recorded here, following [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/). This section tracks unreleased work and does not claim that a package release has been published.

## [Unreleased]

### Added

- Initial MSR adapter for Cloud Firestore using the Google Cloud Node.js server SDK and MSR Core 1.0.0. The public surface includes a typed configuration, Firestore database wrapper, and asynchronous `FirestoreRunner` library API. ([#3](https://github.com/migration-script-runner/msr-firestore/issues/3), [#7](https://github.com/migration-script-runner/msr-firestore/issues/7))
- Explicit Firestore callback transactions for migration code. ([#7](https://github.com/migration-script-runner/msr-firestore/issues/7))
- User guides, API reference, and support matrix for the implemented Cloud Firestore adapter. ([#10](https://github.com/migration-script-runner/msr-firestore/issues/10))

### Fixed

- Validate every Firestore migration-history document before ordering records; malformed records, including a missing timestamp, now fail fast. ([#35](https://github.com/migration-script-runner/msr-firestore/pull/35))

For current runtime support, execution limits, and unsupported features, see the [support matrix](SUPPORT-MATRIX.md), [Getting Started guide](docs/getting-started.md), and [writing migrations guide](docs/writing-migrations.md). This adapter targets Cloud Firestore, not Firebase Realtime Database.
