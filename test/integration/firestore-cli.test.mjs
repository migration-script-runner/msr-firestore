import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {URL, fileURLToPath} from 'node:url';
import {Firestore} from '@google-cloud/firestore';
import process from 'node:process';
import {test} from 'node:test';

const emulatorHost = '127.0.0.1:8080';
const projectId = 'demo-msr-firestore-integration';
const cliEntry = fileURLToPath(new URL('../../scripts/firestore-cli-entry.mjs', import.meta.url));
const require = createRequire(import.meta.url);

function assertEmulatorOnlyEnvironment() {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, emulatorHost);
  assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, undefined);
  assert.equal(process.env.GOOGLE_CLOUD_PROJECT, undefined);
  assert.equal(process.env.GCLOUD_PROJECT, projectId);
  assert.equal(process.env.FIREBASE_TOKEN, undefined);
  assert.match(process.env.CLOUDSDK_CONFIG ?? '', /msr-firestore-emulator-/);
  assert.equal(JSON.parse(process.env.FIREBASE_CONFIG ?? 'null')?.projectId, projectId);
}

function runCli(folder, historyCollection) {
  const result = spawnSync(process.execPath, [
    cliEntry,
    'migrate',
    '--folder',
    folder,
    '--table-name',
    historyCollection,
  ], {
    cwd: folder,
    env: process.env,
    encoding: 'utf8',
    timeout: 30_000,
  });

  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

async function clearCollection(firestore, collectionName) {
  const collection = firestore.collection(collectionName);
  const snapshot = await collection.get();
  if (!snapshot.empty) {
    await firestore.recursiveDelete(collection);
  }
}

test('packaged adapter runs a migration through the Core CLI against the emulator', {
  skip: process.env.MSR_FIRESTORE_INTEGRATION !== 'true' && 'Run npm run test:integration to start the isolated emulator',
}, async (t) => {
  assertEmulatorOnlyEnvironment();
  const suffix = randomUUID().replaceAll('-', '');
  const historyCollection = `_msr_cli_history_${suffix}`;
  const dataCollection = `_msr_cli_data_${suffix}`;
  const runId = randomUUID();
  const folder = await mkdtemp(join(tmpdir(), 'msr-firestore-cli-migration-'));
  const firestore = new Firestore({projectId});
  const migrationPath = join(folder, 'V202612110018_cli_fixture.js');
  await writeFile(migrationPath, `Object.defineProperty(exports, '__esModule', {value: true});
exports.default = class CliFixture {
    async up(db) {
      await db.collection('${dataCollection}').doc('one').create({runId: '${runId}', source: 'core-cli'});
      return 'CLI migration applied';
    }
  };\n`);
  assert.equal(typeof require(migrationPath).default, 'function');

  t.after(async () => {
    try {
      await clearCollection(firestore, historyCollection);
      await clearCollection(firestore, dataCollection);
    } finally {
      try {
        await firestore.terminate();
      } finally {
        await rm(folder, {recursive: true, force: true});
      }
    }
  });

  const firstOutput = runCli(folder, historyCollection);
  assert.match(firstOutput, /Successfully executed 1 migration\(s\)/);
  const dataAfterFirstRun = await firestore.collection(dataCollection).doc('one').get();
  assert.equal(dataAfterFirstRun.exists, true);
  assert.deepEqual(dataAfterFirstRun.data(), {runId, source: 'core-cli'});
  const firstHistory = await firestore.collection(historyCollection).get();
  assert.equal(firstHistory.size, 1);
  assert.equal(firstHistory.docs[0].id, '202612110018');
  assert.equal(firstHistory.docs[0].data().name, 'V202612110018_cli_fixture.js');
  assert.equal(firstHistory.docs[0].data().result, 'CLI migration applied');

  const secondOutput = runCli(folder, historyCollection);
  assert.match(secondOutput, /Successfully executed 0 migration\(s\)/);
  const dataAfterSecondRun = await firestore.collection(dataCollection).get();
  const historyAfterSecondRun = await firestore.collection(historyCollection).get();
  assert.equal(dataAfterSecondRun.size, 1);
  assert.deepEqual(dataAfterSecondRun.docs[0].data(), dataAfterFirstRun.data());
  assert.equal(historyAfterSecondRun.size, 1);
  assert.deepEqual(historyAfterSecondRun.docs[0].data(), firstHistory.docs[0].data());
});
