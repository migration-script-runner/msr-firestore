# Writing Cloud Firestore migrations

MSR Core discovers timestamped migration files from `config.folder`. The Firestore examples here use the adapter's tested CommonJS JavaScript class format. Core's default file patterns also match SQL migration filenames, but the Firestore adapter does not implement the SQL migration interface. If your folder contains other Core-supported formats, restrict `config.filePatterns` to Firestore-compatible JavaScript, for example `/^V(\d{12})_.*\.js$/`. If authoring migrations in TypeScript, compile them to CommonJS JavaScript before running them or configure a compatible TypeScript loader in the host application; the Firestore package does not configure one.

## Name and export a migration

Use a unique 12-digit timestamp in a filename matching the default Core JavaScript pattern, for example `V202612130001_create_profile.js`. Export one class with an `up(db)` method:

```js
exports.default = class CreateProfile {
  async up(db) {
    await db.collection('profiles').doc('schema-version').create({version: 1});
    return 'Created the profile schema marker';
  }
};
```

The migration receives the adapter's Firestore database wrapper. Use Cloud Firestore collection and document references; Realtime Database paths and `firebase-admin` APIs do not apply.

## Use a Firestore callback transaction when needed

The adapter exposes `db.runTransaction(callback)`. Only the operations explicitly issued through the transaction callback are grouped atomically:

```js
exports.default = class EnsureProfileVersion {
  async up(db) {
    const marker = db.collection('profiles').doc('schema-version');

    await db.runTransaction(async (transaction) => {
      const current = await transaction.get(marker);
      if (!current.exists) {
        transaction.create(marker, {version: 1});
      }
    });

    return 'Ensured the profile schema marker';
  }
};
```

Firestore may invoke the callback again after contention. Keep callback logic safe to replay and avoid external side effects inside it. The migration history write is outside this callback; this does not make the entire migration atomic.

## History, failures, and reruns

The default `msr_migrations` collection stores a document per Core timestamp. MSR reads and validates every history document before sorting by numeric timestamp. A malformed record—including a missing timestamp or an ID that does not match the timestamp—fails fast instead of being silently ignored. A duplicate timestamp cannot overwrite an existing record.

The adapter supports one migration runner at a time. If `up()` writes documents and then fails, the writes can remain while the success history record is absent. A later run may execute the migration again. Design migrations to be idempotent or provide a deliberate reconciliation path; do not assume automatic retry or exactly-once behavior.

The runner inherits Core's explicit `down(targetVersion)` method, which can call migration `down()` methods and remove their history records; this path is not covered by a Firestore-specific integration test and does not restore a backup. Automatic down-on-failure rollback is disabled (`rollbackStrategy = NONE`). Whole-migration atomicity, Core-managed transaction modes, distributed locking, and adapter-managed backup/restore are not provided in v1.0.0. Review the [support matrix](../SUPPORT-MATRIX.md) before running migrations against a production project.
