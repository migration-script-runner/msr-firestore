# Cloud Firestore v1.0.0 support matrix

**Status:** Implemented support contract for the code on `main`; this is Cloud Firestore, not Firebase Realtime Database.
**Checked:** 2026-12-13 at `0ac26e383bd390f15f0dfb4cbb2e3d3f99baca89`.

This matrix describes behavior present in the repository. It does not claim that a package release has been published. The GitHub repository had no release or version tag on the check date.

## Verified package and runtime

| Area | Current contract | Evidence |
| --- | --- | --- |
| Package and Core | `@migration-script-runner/firestore` manifest version `1.0.0`; Core dependency `^1.0.0`; Cloud Firestore server SDK `@google-cloud/firestore` pinned to `9.4.1`. | [`package.json`](package.json), [`package-lock.json`](package-lock.json) |
| Node.js | `engines.node` is `^22.0.0 || ^24.0.0 || ^26.0.0`. `.nvmrc` selects Node 22 locally. GitHub Actions tests 22, 24, and 26; all three lines are listed as LTS by Node.js on the check date. | [`package.json`](package.json), [`.nvmrc`](.nvmrc), [test workflow](.github/workflows/test.yml), [Node.js release status](https://nodejs.org/en/about/previous-releases) |
| Firestore service | Uses the managed Cloud Firestore Native-mode server API through the Google Cloud Node.js client. No server version is pinned by this adapter. No RTDB tree/path model, RTDB SDK, or mobile/web client is supported. | [Firestore data model](https://docs.cloud.google.com/firestore/native/docs/data-model), [server client libraries](https://docs.cloud.google.com/firestore/native/docs/reference/libraries), [`package.json`](package.json) |
| Authentication | The server SDK uses Application Default Credentials (ADC). `FirestoreConfig.projectId` is optional when the SDK can infer the project. Server credentials are privileged and bypass Firestore Security Rules. Emulator tests use no production credentials and do not verify real IAM. | [`FirestoreConfig`](src/model/FirestoreConfig.ts), [ADC overview](https://docs.cloud.google.com/docs/authentication/application-default-credentials), [server client libraries](https://docs.cloud.google.com/firestore/native/docs/reference/libraries) |
| Isolated integration tests | The repository harness starts Firestore Emulator `1.22.0` with Java 21, demo project `demo-msr-firestore-integration`, and local endpoint `127.0.0.1:8080`; it removes real project/credential environment variables and uses a temporary Cloud SDK config. | [`firebase.json`](firebase.json), [`scripts/run-firestore-integration.mjs`](scripts/run-firestore-integration.mjs), [`test/integration/`](test/integration/), [Emulator guide](https://docs.cloud.google.com/firestore/native/docs/emulator) |

## Implemented behavior and limits

| Area | Status | Behavior |
| --- | --- | --- |
| Public execution API | **Supported** | Library API only: `FirestoreConfig`, `FirestoreDB`, `IFirestoreDB`, `FirestoreRunner`, and `FirestoreRunnerOptions`. `FirestoreRunner.getInstance()` initializes asynchronously; use `close()` to terminate the client. |
| Migration file format | **Supported** | The documented and tested Firestore migration format is a CommonJS JavaScript class with an `up(db)` method and a default export. Use a unique 12-digit timestamp in the default `V<timestamp>_<description>.js` filename pattern. Compile TypeScript migrations to compatible CommonJS JavaScript before running them, or configure a compatible TypeScript loader in the host application. The adapter does not provide an SQL migration interface. |
| History | **Supported** | The `msr_migrations` collection is the default. Each record uses the decimal Core timestamp as document ID and stores Core execution metadata. All documents are read and validated before being returned in ascending timestamp order; malformed records, including a missing timestamp or mismatched ID, fail fast. Creating a duplicate timestamp fails rather than overwriting history. |
| Migration failure and retry | **Supported with limits** | MSR does not automatically retry an arbitrary migration body. If `up()` fails after writing data, those writes may remain and no success history record is saved. A later run can execute the migration again; migrations should be idempotent or safely reconcilable. This is not exactly-once execution. |
| Explicit Firestore callback transactions | **Supported** | `db.runTransaction(callback)` is available for operations explicitly issued through that callback. Firestore may replay the callback, so it must be retry-safe and must not perform external side effects. A callback transaction does not include the migration history write or make the whole migration atomic. |
| Whole-migration atomicity | **Unsupported** | v1.0.0 does not guarantee atomicity across the migration body and its history record. Partial effects can remain after failure. |
| Concurrent runners | **Unsupported** | Owner-confirmed v1.0.0 boundary: only one runner may execute against a Firestore database at a time. The adapter does not enforce this with a distributed lock; the deployment/operator must serialize runs. |
| Core-managed transaction modes | **Unsupported** | The adapter requires `transaction.mode = NONE`; it does not provide Core-managed per-migration or per-batch transactions. Explicit Firestore callback transactions remain available as described above. |
| Automatic rollback and backup | **Unsupported** | The adapter requires `rollbackStrategy = NONE` and `backupMode = MANUAL`; it does not provide automatic down-on-failure rollback or an adapter-managed backup/restore provider. Use operator-managed Firestore recovery procedures. |
| Explicit Core `down(targetVersion)` | **Inherited API; not Firestore-integration-tested** | `FirestoreRunner` inherits Core's manual rollback method. It can invoke migration `down()` methods and remove matching history records, but the current Firestore integration suite does not validate this path. It is not an automatic rollback or backup guarantee. |
| Command-line interface | **Not provided** | The package has no `createCLI()` export or `bin` entry. The CLI composition in `scripts/` exists only to test Core integration; it is not a shipped Firestore command. |

`FirestoreConfig` rejects unsupported transaction, backup, rollback-strategy, or locking settings before creating the Firestore client. This disables Core-managed automatic rollback on a failed migration; it does not remove the inherited explicit `down(targetVersion)` method. Emulator tests do not validate real IAM, production contention, indexes, or every Firestore limit.

## Owner-confirmed v1.0.0 decisions

The owner confirmed on 2026-12-09 that runs must be serialized to one runner per Firestore database and that the adapter does not guarantee whole-migration atomicity. Core lock renewal is a shared future goal for adapters, but is not a Firestore v1.0.0 blocker while concurrent runners are unsupported.

For source-level API details and usage examples, see the [documentation index](docs/README.md), [API reference](docs/api-reference.md), and [migration guide](docs/writing-migrations.md).
