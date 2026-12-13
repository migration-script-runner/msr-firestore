# Getting started

MSR Firestore is a library adapter for **Cloud Firestore** using the Google Cloud server SDK. It does not target Firebase Realtime Database.

## Requirements and package availability

The package manifest is version `1.0.0` and supports Node.js 22, 24, and 26. The repository currently has no GitHub release or version tag; verify package availability in the npm registry before installing from it. When the package is available, install it in your application with:

```sh
npm install @migration-script-runner/firestore
```

Use a Cloud Firestore database in Native mode. The server SDK uses privileged IAM credentials and bypasses Firestore Security Rules. Configure Google Cloud [Application Default Credentials (ADC)](https://docs.cloud.google.com/docs/authentication/application-default-credentials) for the environment and grant only the access the migration requires. `FirestoreConfig.projectId` is optional when the SDK can infer the project.

## Run migrations from a Node.js application

Create a migration folder and a CommonJS JavaScript migration as described in [Writing migrations](writing-migrations.md). Initialize the runner with the folder, apply pending migrations, and always close the client:

```js
const {FirestoreConfig, FirestoreRunner} = require('@migration-script-runner/firestore');

async function migrate() {
  const config = new FirestoreConfig();
  config.folder = './migrations';
  config.filePatterns = [/^V(\d{12})_.*\.js$/];
  config.projectId = process.env.GOOGLE_CLOUD_PROJECT;

  const runner = await FirestoreRunner.getInstance({config});
  try {
    const result = await runner.up();
    if (!result.success) {
      throw new Error('Cloud Firestore migrations failed');
    }
  } finally {
    await runner.close();
  }
}

migrate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

The SDK honors `FIRESTORE_EMULATOR_HOST` when connecting to a local Firestore Emulator. Emulator settings are separate from real Google Cloud authentication. The repository's own isolated test harness removes production credentials and uses a demo project; see [Contributing](../CONTRIBUTING.md) for its exact setup. Emulator tests do not validate real IAM or production behavior.

## v1.0.0 execution boundaries

Run only one migration runner against a Firestore database at a time. A failed migration may leave document writes in place without a success history record, so make migrations safe to reconcile or rerun. The adapter does not make an entire migration atomic, provide distributed locking, or create/restore backups. See the [support matrix](../SUPPORT-MATRIX.md) before planning production runs.
