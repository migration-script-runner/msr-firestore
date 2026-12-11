import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import process from 'node:process';
import {SilentLogger} from '@migration-script-runner/core';
import {FirestoreConfig, FirestoreRunner} from '../../dist/index.js';
import {test} from 'node:test';

const emulatorHost = '127.0.0.1:8080';
const projectId = 'demo-msr-firestore-integration';
const require = createRequire(import.meta.url);

function assertEmulatorOnlyEnvironment() {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, emulatorHost);
  assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, undefined);
  assert.equal(process.env.GOOGLE_CLOUD_PROJECT, undefined);
  assert.equal(process.env.GCLOUD_PROJECT, projectId);
  assert.equal(process.env.FIREBASE_TOKEN, undefined);
  assert.match(process.env.CLOUDSDK_CONFIG ?? '', /msr-firestore-emulator-/);
}

async function createRunner(folder, tableName) {
  const config = new FirestoreConfig();
  config.folder = folder;
  config.projectId = projectId;
  config.tableName = tableName;
  return FirestoreRunner.getInstance({config, logger: new SilentLogger()});
}

async function clearCollection(firestore, collectionName) {
  const snapshot = await firestore.collection(collectionName).get();
  if (!snapshot.empty) {
    await firestore.recursiveDelete(firestore.collection(collectionName));
  }
}

test('Core runner applies a migration once and records expected history', {
  skip: process.env.MSR_FIRESTORE_INTEGRATION !== 'true' && 'Run npm run test:integration to start the isolated emulator',
}, async (t) => {
  assertEmulatorOnlyEnvironment();
  const suffix = randomUUID().replaceAll('-', '');
  const historyCollection = `_msr_history_${suffix}`;
  const dataCollection = `_msr_data_${suffix}`;
  const folder = await mkdtemp(join(tmpdir(), 'msr-firestore-migration-'));
  const migrationPath = join(folder, 'V202612110001_create_fixture.js');
  await writeFile(migrationPath, `Object.defineProperty(exports, '__esModule', {value: true});
exports.default = class InitialFixture {
    async up(db) {
      const document = db.collection('${dataCollection}').doc('one');
      await db.runTransaction(async (transaction) => {
        transaction.create(document, {created: true});
      });
      return 'fixture created';
    }
  };\n`);
  assert.equal(typeof require(migrationPath).default, 'function');

  const runner = await createRunner(folder, historyCollection);
  t.after(async () => {
    try {
      await clearCollection(runner.getDatabase(), historyCollection);
      await clearCollection(runner.getDatabase(), dataCollection);
    } finally {
      try {
        await runner.close();
      } finally {
        await rm(folder, {recursive: true, force: true});
      }
    }
  });

  const first = await runner.up();
  assert.equal(first.success, true, first.errors?.map(String).join('\n'));
  assert.equal(first.executed.length, 1);
  const history = await runner.getDatabase().collection(historyCollection).get();
  assert.equal(history.size, 1);
  assert.equal(history.docs[0].data().timestamp, 202612110001);
  assert.equal(history.docs[0].id, '202612110001');
  assert.equal(history.docs[0].data().name, 'V202612110001_create_fixture.js');
  assert.equal(typeof history.docs[0].data().username, 'string');
  assert.equal(typeof history.docs[0].data().startedAt, 'number');
  assert.equal(typeof history.docs[0].data().finishedAt, 'number');
  assert.equal(history.docs[0].data().result, 'fixture created');
  assert.deepEqual(
    (await runner.getDatabase().collection(dataCollection).doc('one').get()).data(),
    {created: true}
  );

  const second = await runner.up();
  assert.equal(second.success, true);
  assert.equal(second.executed.length, 0);
  const unchangedData = await runner.getDatabase().collection(dataCollection).get();
  const unchangedHistory = await runner.getDatabase().collection(historyCollection).get();
  assert.equal(unchangedData.size, 1);
  assert.deepEqual(unchangedData.docs[0].data(), {created: true});
  assert.equal(unchangedHistory.size, 1);
  assert.deepEqual(unchangedHistory.docs[0].data(), history.docs[0].data());
});

test('failed migration keeps partial data and does not write a success history record', {
  skip: process.env.MSR_FIRESTORE_INTEGRATION !== 'true' && 'Run npm run test:integration to start the isolated emulator',
}, async (t) => {
  assertEmulatorOnlyEnvironment();
  const suffix = randomUUID().replaceAll('-', '');
  const historyCollection = `_msr_failure_history_${suffix}`;
  const dataCollection = `_msr_failure_data_${suffix}`;
  const folder = await mkdtemp(join(tmpdir(), 'msr-firestore-failure-'));
  const migrationPath = join(folder, 'V202612110002_partial_failure.js');
  await writeFile(migrationPath, `Object.defineProperty(exports, '__esModule', {value: true});
exports.default = class PartialFailure {
    async up(db) {
      await db.collection('${dataCollection}').doc('partial').create({written: true});
      throw new Error('expected migration failure');
    }
  };\n`);
  assert.equal(typeof require(migrationPath).default, 'function');

  const runner = await createRunner(folder, historyCollection);
  t.after(async () => {
    try {
      await clearCollection(runner.getDatabase(), historyCollection);
      await clearCollection(runner.getDatabase(), dataCollection);
    } finally {
      try {
        await runner.close();
      } finally {
        await rm(folder, {recursive: true, force: true});
      }
    }
  });

  const result = await runner.up();
  assert.equal(result.success, false, result.errors?.map(String).join('\n'));
  assert.equal((await runner.getDatabase().collection(dataCollection).doc('partial').get()).exists, true);
  assert.equal((await runner.getDatabase().collection(historyCollection).get()).size, 0);
});
