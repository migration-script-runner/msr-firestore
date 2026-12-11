import {createRequire} from 'node:module';
import process from 'node:process';
import {createCLI} from '@migration-script-runner/core';

const emulatorHost = '127.0.0.1:8080';
const projectId = 'demo-msr-firestore-integration';
const firebaseConfig = JSON.parse(process.env.FIREBASE_CONFIG ?? 'null');

if (process.env.FIRESTORE_EMULATOR_HOST !== emulatorHost
  || process.env.GCLOUD_PROJECT !== projectId
  || firebaseConfig?.projectId !== projectId
  || process.env.GOOGLE_APPLICATION_CREDENTIALS !== undefined
  || process.env.GOOGLE_CLOUD_PROJECT !== undefined
  || process.env.FIREBASE_TOKEN !== undefined) {
  throw new Error('Refusing Firestore CLI integration outside the isolated demo emulator environment.');
}

if (!/msr-firestore-emulator-/.test(process.env.CLOUDSDK_CONFIG ?? '')) {
  throw new Error('Refusing Firestore CLI integration without a temporary Cloud SDK configuration directory.');
}

const require = createRequire(import.meta.url);
const {FirestoreConfig, FirestoreRunner} = require('@migration-script-runner/firestore');
const {version} = require('@migration-script-runner/firestore/package.json');
const config = new FirestoreConfig();
config.projectId = projectId;

const program = createCLI({
  name: 'msr-firestore-integration',
  description: 'Test-only Cloud Firestore CLI composition',
  version,
  config,
  createRunner: (resolvedConfig, dependencies) => FirestoreRunner.getInstance({
    config: resolvedConfig,
    ...dependencies,
  }),
});

await program.parseAsync(process.argv);
