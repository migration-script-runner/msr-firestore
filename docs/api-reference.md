# API reference

This is a hand-maintained reference to the package's public exports. The compiled TypeScript declarations in [`dist/`](../dist/) are the definitive signatures for a particular package build.

## Runtime exports

### `FirestoreConfig`

Configuration class extending MSR Core's `Config`.

- `projectId?: string` — optional Cloud project ID passed to the Google Cloud Firestore client.
- `folder` — inherited Core migration folder setting.
- `tableName` — inherited Core property used here as the Firestore history collection name; defaults to `msr_migrations`.
- `transaction.mode`, `backupMode`, `rollbackStrategy`, and `locking.enabled` are initialized to the supported Firestore values. The adapter rejects unsupported overrides before creating a client.

### `FirestoreRunner`

MSR Core runner for Cloud Firestore.

- `static getInstance(options: FirestoreRunnerOptions): Promise<FirestoreRunner>` asynchronously resolves configuration and initializes the adapter.
- `up()` is inherited from MSR Core and executes pending migrations.
- `down(targetVersion)` is inherited from MSR Core and requests migration `down()` methods through the target timestamp. This path is not covered by a Firestore-specific integration test; it does not restore a backup.
- `migrate()`, `list()`, and `validate()` are also inherited from Core. Refer to the [MSR Core `MigrationScriptRunner` API](https://core.migration-script-runner.dev/api/migration-script-runner.html) for their signatures and results.
- `getDatabase()` returns the underlying `@google-cloud/firestore` client.
- `close(): Promise<void>` terminates the Firestore client; call it in a `finally` block.

### `FirestoreDB`

Database wrapper exported for typed integration. It wraps a Firestore client and provides `collection(path)`, `doc(path)`, `runTransaction(callback)`, `checkConnection()`, and `close()`. Most applications can use `FirestoreRunner` rather than constructing this wrapper directly.

## Type exports

### `IFirestoreDB`

Migration database interface. It exposes the Firestore server client, collection/document references, callback transactions, and `close()`.

### `FirestoreRunnerOptions<TDB, TConfig>`

Type alias to Core `IRunnerOptions` with Firestore defaults: `TDB` defaults to `IFirestoreDB` and `TConfig` defaults to `FirestoreConfig`. It allows applications to type the options passed to `FirestoreRunner.getInstance()`.

## CLI availability

The package exports no CLI factory and defines no executable. The repository's test-only CLI composition is not a public API. See the [documentation index](README.md) for the available library guides.
