# MSR: Firestore

Cloud Firestore adapter for Migration Script Runner (MSR), backed by the Google Cloud Firestore server SDK.

The package manifest is version `1.0.0`. Check package availability in the npm registry before installing; this repository has no GitHub release or version tag yet. This adapter targets **Cloud Firestore**, not Firebase Realtime Database.

[![Coverage Status](https://coveralls.io/repos/github/migration-script-runner/msr-firestore/badge.svg?branch=main)](https://coveralls.io/github/migration-script-runner/msr-firestore?branch=main)

[💻 GitHub](https://github.com/migration-script-runner/msr-firestore)

## Documentation

- [Documentation index](docs/README.md)
- [Getting started](docs/getting-started.md)
- [API reference](docs/api-reference.md)
- [Writing migrations](docs/writing-migrations.md)
- [v1.0.0 support matrix](SUPPORT-MATRIX.md)
- [Changelog](CHANGELOG.md)

# Quick start

Create a `migrations` directory and add a CommonJS migration such as `V202612110001_create_profile.js`. The export shape below matches the default-export form produced by the TypeScript CommonJS compiler and consumed by Core's migration loader:

```js
Object.defineProperty(exports, '__esModule', {value: true});
exports.default = class CreateProfile {
  async up(db) {
    await db.collection('profiles').doc('schema-version').create({version: 1});
    return 'Created the profile schema marker';
  }
};
```

Then run the adapter from your application:

```js
const {FirestoreConfig, FirestoreRunner} = require('@migration-script-runner/firestore');

async function migrate() {
  const config = new FirestoreConfig();
  config.projectId = process.env.GOOGLE_CLOUD_PROJECT;
  config.folder = './migrations';
  config.filePatterns = [/^V(\d{12})_.*\.js$/];

  const runner = await FirestoreRunner.getInstance({config});
  try {
    const result = await runner.up();
    if (!result.success) throw new Error('Firestore migrations failed');
  } finally {
    await runner.close();
  }
}

migrate();
```

The server SDK uses [Application Default Credentials](https://docs.cloud.google.com/docs/authentication/application-default-credentials). Configure an appropriate Google Cloud identity before connecting to a real project.

## Current scope and limits

The package exposes `FirestoreConfig`, `FirestoreDB`, `IFirestoreDB`, `FirestoreRunner`, and `FirestoreRunnerOptions` for a library-based migration path. It does not expose `createCLI()` or ship a command-line interface. See the [API reference](docs/api-reference.md).

The v1.0.0 support boundary requires deployments to run one migration runner at a time. A whole migration is not atomic: if a migration fails after writing documents, those effects can remain while its success record is absent. Design migrations so operators can safely reconcile or rerun them. Firestore callback transactions are available explicitly through `db.runTransaction`; Firestore may replay the callback, so keep external side effects outside it. Core-managed transaction modes, adapter-managed backup/restore, and distributed locking are not provided. The adapter validates configuration before creating a client and requires Core transaction mode `NONE`, backup mode `MANUAL`, rollback strategy `NONE`, and disabled locking.

Migration history is stored in the `msr_migrations` collection by default, with each Core timestamp as the document ID and a numeric timestamp field for oldest-first ordering. Every history document is validated when the records are loaded; a malformed record, including one missing its timestamp, stops the migration run rather than being treated as not yet executed. Set `config.tableName` to choose another single-level collection name.

## Development

Use `.nvmrc` for local Node.js 22; supported LTS lines are 22, 24, and 26. Install dependencies with `npm ci`, then run `npm test` and `npm run test:integration`. The test command includes lint, a clean TypeScript build, compile-time API checks, and package tests. The integration command runs the adapter against the isolated local Cloud Firestore Emulator; it removes credential and project environment variables and fails unless the local demo emulator endpoint is configured. Run `npm run test:coverage` for a combined unit and emulator coverage report. The pre-commit hook runs the stricter local coverage gate; GitHub Actions does not require its thresholds. Emulator results do not validate real IAM or production concurrency, indexes, or every Firestore limit.

## Project policies

- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)

## License

See the [MIT License with Commons Clause and Attribution Requirements](LICENSE).
