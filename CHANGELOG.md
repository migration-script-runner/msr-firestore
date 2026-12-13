# Changelog

Changes for MSR Firestore are recorded here. Dates and published-release wording are added only when a release is made. No GitHub release or version tag was found in the repository at the time of this documentation review.

## [1.0.0] - Unreleased

### Added

- Initial MSR adapter for Cloud Firestore using the Google Cloud Node.js server SDK and MSR Core 1.0.0. The public surface includes a typed configuration, Firestore database wrapper, and asynchronous `FirestoreRunner` library API. ([#3](https://github.com/migration-script-runner/msr-firestore/issues/3), [#7](https://github.com/migration-script-runner/msr-firestore/issues/7))
- Firestore migration history stored as timestamp-keyed documents, with malformed-record validation and fail-fast behavior. ([#7](https://github.com/migration-script-runner/msr-firestore/issues/7), [#35](https://github.com/migration-script-runner/msr-firestore/pull/35))
- Explicit Firestore callback transactions for migration code. ([#7](https://github.com/migration-script-runner/msr-firestore/issues/7))
- Isolated Firestore Emulator integration coverage, package tests, and CI checks for Node.js 22, 24, and 26. ([#5](https://github.com/migration-script-runner/msr-firestore/issues/5), [#6](https://github.com/migration-script-runner/msr-firestore/issues/6), [#18](https://github.com/migration-script-runner/msr-firestore/issues/18), [#24](https://github.com/migration-script-runner/msr-firestore/issues/24), [#25](https://github.com/migration-script-runner/msr-firestore/issues/25))
- Contributor, security, and community policies. ([#4](https://github.com/migration-script-runner/msr-firestore/issues/4))

### Support boundaries

- Serialize execution to one runner per Firestore database. The adapter does not provide distributed locking.
- A complete migration is not atomic. A failed migration can leave data changes without a success history record; migrations may be run again and should be safe to reconcile.
- The adapter does not provide a CLI, Core-managed transaction modes, automatic down-on-failure rollback, or adapter-managed backup/restore. The inherited explicit Core `down(targetVersion)` method has not been validated by a Firestore integration test.
- The package targets Cloud Firestore, not Firebase Realtime Database.
