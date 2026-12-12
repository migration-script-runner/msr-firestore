import {expect} from 'chai';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Firestore} from '@google-cloud/firestore';
import process from 'node:process';

const emulatorHost = '127.0.0.1:8080';
const projectId = 'demo-msr-firestore-integration';
const cliEntry = join(__dirname, '../../scripts/firestore-cli-entry.mjs');
const nodeRequire = createRequire(__filename);

function assertEmulatorOnlyEnvironment(): void {
  expect(process.env.FIRESTORE_EMULATOR_HOST).to.equal(emulatorHost);
  expect(process.env.GOOGLE_APPLICATION_CREDENTIALS).to.equal(undefined);
  expect(process.env.GOOGLE_CLOUD_PROJECT).to.equal(undefined);
  expect(process.env.GCLOUD_PROJECT).to.equal(projectId);
  expect(process.env.FIREBASE_TOKEN).to.equal(undefined);
  expect(process.env.CLOUDSDK_CONFIG ?? '').to.match(/msr-firestore-emulator-/);
  expect(JSON.parse(process.env.FIREBASE_CONFIG ?? 'null')?.projectId).to.equal(projectId);
}

function runCli(folder: string, historyCollection: string): string {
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

  expect(result.error?.message).to.equal(undefined);
  expect(result.status, `${result.stdout}\n${result.stderr}`).to.equal(0);
  return result.stdout;
}

async function clearCollection(firestore: Firestore, collectionName: string): Promise<void> {
  const collection = firestore.collection(collectionName);
  const snapshot = await collection.get();
  if (!snapshot.empty) await firestore.recursiveDelete(collection);
}

describe('Packaged adapter Core CLI integration', () => {
  it('runs a migration through the package exports against the emulator', async function() {
    if (process.env.MSR_FIRESTORE_INTEGRATION !== 'true') this.skip();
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
  };
`);
    const migration = nodeRequire(migrationPath) as {default?: unknown};

    try {
      expect(migration.default).to.be.a('function');
      const firstOutput = runCli(folder, historyCollection);
      expect(firstOutput).to.match(/Successfully executed 1 migration\(s\)/);
      const dataAfterFirstRun = await firestore.collection(dataCollection).doc('one').get();
      expect(dataAfterFirstRun.exists).to.equal(true);
      expect(dataAfterFirstRun.data()).to.deep.equal({runId, source: 'core-cli'});
      const firstHistory = await firestore.collection(historyCollection).get();
      expect(firstHistory.size).to.equal(1);
      expect(firstHistory.docs[0].id).to.equal('202612110018');
      expect(firstHistory.docs[0].data().name).to.equal('V202612110018_cli_fixture.js');
      expect(firstHistory.docs[0].data().result).to.equal('CLI migration applied');

      const secondOutput = runCli(folder, historyCollection);
      expect(secondOutput).to.match(/Successfully executed 0 migration\(s\)/);
      const dataAfterSecondRun = await firestore.collection(dataCollection).get();
      const historyAfterSecondRun = await firestore.collection(historyCollection).get();
      expect(dataAfterSecondRun.size).to.equal(1);
      expect(dataAfterSecondRun.docs[0].data()).to.deep.equal(dataAfterFirstRun.data());
      expect(historyAfterSecondRun.size).to.equal(1);
      expect(historyAfterSecondRun.docs[0].data()).to.deep.equal(firstHistory.docs[0].data());
    } finally {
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
    }
  });
});
