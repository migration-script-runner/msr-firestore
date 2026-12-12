import {expect} from 'chai';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import process from 'node:process';
import {Firestore} from '@google-cloud/firestore';
import {SilentLogger} from '@migration-script-runner/core';
import type {IConfigLoader} from '@migration-script-runner/core';
import {FirestoreConfig, FirestoreRunner} from '../../src';

const emulatorHost = '127.0.0.1:8080';
const projectId = 'demo-msr-firestore-integration';
const nodeRequire = createRequire(__filename);

function assertEmulatorOnlyEnvironment(): void {
  expect(process.env.FIRESTORE_EMULATOR_HOST).to.equal(emulatorHost);
  expect(process.env.GOOGLE_APPLICATION_CREDENTIALS).to.equal(undefined);
  expect(process.env.GOOGLE_CLOUD_PROJECT).to.equal(undefined);
  expect(process.env.GCLOUD_PROJECT).to.equal(projectId);
  expect(process.env.FIREBASE_TOKEN).to.equal(undefined);
  expect(process.env.CLOUDSDK_CONFIG ?? '').to.match(/msr-firestore-emulator-/);
}

async function createRunner(folder: string, tableName: string): Promise<FirestoreRunner> {
  const config = new FirestoreConfig();
  config.folder = folder;
  config.projectId = projectId;
  config.tableName = tableName;
  return FirestoreRunner.getInstance({config, logger: new SilentLogger()});
}

async function createRunnerWithDefaultConfig(folder: string, tableName: string): Promise<FirestoreRunner> {
  const configLoader: IConfigLoader<FirestoreConfig> = {
    load: (_overrides, _options, defaults) => {
      const config = defaults ?? new FirestoreConfig();
      expect(config).to.be.instanceOf(FirestoreConfig);
      config.folder = folder;
      config.projectId = projectId;
      config.tableName = tableName;
      return config;
    },
    applyEnvironmentVariables: () => undefined,
  };
  return FirestoreRunner.getInstance({configLoader, logger: new SilentLogger()});
}

async function clearCollection(firestore: Firestore, collectionName: string): Promise<void> {
  const collection = firestore.collection(collectionName);
  const snapshot = await collection.get();
  if (!snapshot.empty) await firestore.recursiveDelete(collection);
}

describe('FirestoreRunner integration', () => {
  it('applies a migration once and records Firestore history', async function() {
    if (process.env.MSR_FIRESTORE_INTEGRATION !== 'true') this.skip();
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
  };
`);
    const migration = nodeRequire(migrationPath) as {default?: unknown};
    expect(migration.default).to.be.a('function');

    const runner = await createRunnerWithDefaultConfig(folder, historyCollection);
    try {
      const first = await runner.up();
      expect(first.success, first.errors?.map(String).join('\n')).to.equal(true);
      expect(first.executed).to.have.length(1);
      const history = await runner.getDatabase().collection(historyCollection).get();
      expect(history.size).to.equal(1);
      expect(history.docs[0].data().timestamp).to.equal(202612110001);
      expect(history.docs[0].id).to.equal('202612110001');
      expect(history.docs[0].data().name).to.equal('V202612110001_create_fixture.js');
      expect(history.docs[0].data().username).to.be.a('string');
      expect(history.docs[0].data().startedAt).to.be.a('number');
      expect(history.docs[0].data().finishedAt).to.be.a('number');
      expect(history.docs[0].data().result).to.equal('fixture created');
      expect((await runner.getDatabase().collection(dataCollection).doc('one').get()).data())
        .to.deep.equal({created: true});

      const second = await runner.up();
      expect(second.success).to.equal(true);
      expect(second.executed).to.have.length(0);
      const unchangedData = await runner.getDatabase().collection(dataCollection).get();
      const unchangedHistory = await runner.getDatabase().collection(historyCollection).get();
      expect(unchangedData.size).to.equal(1);
      expect(unchangedData.docs[0].data()).to.deep.equal({created: true});
      expect(unchangedHistory.size).to.equal(1);
      expect(unchangedHistory.docs[0].data()).to.deep.equal(history.docs[0].data());
    } finally {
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
    }
  });

  it('keeps partial data from a failed non-atomic migration without success history', async function() {
    if (process.env.MSR_FIRESTORE_INTEGRATION !== 'true') this.skip();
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
  };
`);
    const migration = nodeRequire(migrationPath) as {default?: unknown};
    expect(migration.default).to.be.a('function');

    const runner = await createRunner(folder, historyCollection);
    try {
      const result = await runner.up();
      expect(result.success, result.errors?.map(String).join('\n')).to.equal(false);
      expect((await runner.getDatabase().collection(dataCollection).doc('partial').get()).exists).to.equal(true);
      expect((await runner.getDatabase().collection(historyCollection).get()).size).to.equal(0);
    } finally {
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
    }
  });
});
