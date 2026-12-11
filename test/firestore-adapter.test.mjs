import assert from 'node:assert/strict';
import {Firestore} from '@google-cloud/firestore';
import {BackupMode, TransactionMode, RollbackStrategy} from '@migration-script-runner/core';
import {test} from 'node:test';
import {FirestoreConfig, FirestoreDB} from '../dist/index.js';
import {FirestoreHandler} from '../dist/service/FirestoreHandler.js';
import {FirestoreMigrationRecords} from '../dist/service/FirestoreMigrationRecords.js';
import {FirestoreSchemaVersion} from '../dist/service/FirestoreSchemaVersion.js';

test('FirestoreConfig defaults to supported Core transaction, backup, rollback, and locking modes', () => {
  const config = new FirestoreConfig();
  assert.equal(config.tableName, 'msr_migrations');
  assert.equal(config.transaction.mode, TransactionMode.NONE);
  assert.equal(config.backupMode, BackupMode.MANUAL);
  assert.equal(config.rollbackStrategy, RollbackStrategy.NONE);
  assert.equal(config.locking.enabled, false);
});

test('FirestoreHandler rejects unsupported backup and rollback modes before creating a handler', async (t) => {
  const unsupportedConfigs = [
    {name: 'Core-managed transaction mode', configure: (config) => { config.transaction.mode = TransactionMode.PER_MIGRATION; }},
    {name: 'full backup mode', configure: (config) => { config.backupMode = BackupMode.FULL; }},
    {name: 'backup rollback strategy', configure: (config) => { config.rollbackStrategy = RollbackStrategy.BACKUP; }},
  ];

  for (const scenario of unsupportedConfigs) {
    await t.test(scenario.name, async () => {
      const config = new FirestoreConfig();
      scenario.configure(config);
      await assert.rejects(
        FirestoreHandler.getInstance(config),
        {name: 'TypeError', message: 'Firestore adapter requires transaction.mode NONE, backupMode MANUAL, rollbackStrategy NONE, and locking disabled.'}
      );
    });
  }
});

test('FirestoreHandler rejects enabled locking before creating a handler', async () => {
  const config = new FirestoreConfig();
  config.locking.enabled = true;

  await assert.rejects(
    FirestoreHandler.getInstance(config),
    {name: 'TypeError', message: 'Firestore adapter requires transaction.mode NONE, backupMode MANUAL, rollbackStrategy NONE, and locking disabled.'}
  );
});

test('FirestoreHandler uses the shared MSR Firestore runner name', async () => {
  const handler = await FirestoreHandler.getInstance(new FirestoreConfig());
  try {
    assert.equal(handler.getName(), 'MSR Firestore Runner');
  } finally {
    await handler.db.close();
  }
});

test('FirestoreDB reports connection failures without throwing', async () => {
  class FailingFirestore extends Firestore {
    async listCollections() {
      throw new Error('connection refused');
    }
  }

  const db = new FirestoreDB(new FailingFirestore({projectId: 'demo-msr-unit'}));
  assert.equal(await db.checkConnection(), false);
  await db.close();
});

test('FirestoreDB reports a responsive client as connected', async () => {
  class ResponsiveFirestore extends Firestore {
    async listCollections() {
      return [];
    }
  }

  const db = new FirestoreDB(new ResponsiveFirestore({projectId: 'demo-msr-unit'}));
  assert.equal(await db.checkConnection(), true);
  await db.close();
});

test('FirestoreSchemaVersion validates lazy collection setup and checks initialization', async () => {
  let queriedCollection;
  let limitValue;
  const db = {
    collection(name) {
      queriedCollection = name;
      return {limit(value) { limitValue = value; return {get: async () => ({empty: false})}; }};
    },
  };
  const schema = new FirestoreSchemaVersion(db, 'history');

  assert.equal(await schema.createTable('history'), true);
  assert.equal(await schema.validateTable('history'), true);
  assert.equal(await schema.isInitialized('history'), true);
  assert.equal(queriedCollection, 'history');
  assert.equal(limitValue, 1);
  await assert.rejects(
    schema.validateTable('nested/history'),
    {name: 'TypeError', message: 'Firestore migration history must use a non-empty collection name without "/".'}
  );
});

test('FirestoreMigrationRecords persists metadata and reads numeric query order', async () => {
  const records = [
    {timestamp: 20, name: 'V000000000020_second.js', username: 'tester', startedAt: 2, finishedAt: 3},
    {timestamp: 10, name: 'V000000000010_first.js', username: 'tester', startedAt: 1, finishedAt: 2},
  ];
  let createdId;
  let createdValue;
  const collection = {
    doc(id) {
      return {
        create: async (value) => { createdId = id; createdValue = value; },
        delete: async () => { createdId = id; },
      };
    },
    orderBy(field, direction) {
      assert.equal(field, 'timestamp');
      assert.equal(direction, 'asc');
      return {get: async () => ({docs: [...records].sort((a, b) => a.timestamp - b.timestamp).map((value) => ({id: String(value.timestamp), data: () => value}))})};
    },
  };
  const service = new FirestoreMigrationRecords(collection);

  await service.save({...records[0], result: 'done', checksum: 'abc', dryRun: false});
  assert.equal(createdId, '20');
  assert.deepEqual(createdValue, {...records[0], result: 'done', checksum: 'abc', dryRun: false});
  const loaded = await service.getAllExecuted();
  assert.deepEqual(loaded.map((record) => record.timestamp), [10, 20]);
  assert.equal(loaded[0].filepath, '');
  await service.remove(20);
  assert.equal(createdId, '20');
});

test('FirestoreMigrationRecords rejects malformed stored history', async () => {
  const service = new FirestoreMigrationRecords({
    orderBy: () => ({get: async () => ({docs: [{data: () => ({timestamp: 'bad'})}]})}),
  });
  await assert.rejects(
    service.getAllExecuted(),
    {name: 'TypeError', message: 'Firestore migration history contains an invalid record.'}
  );
});

test('FirestoreMigrationRecords rejects a document ID that differs from its timestamp', async () => {
  const service = new FirestoreMigrationRecords({
    orderBy: () => ({get: async () => ({docs: [{
      id: '41',
      data: () => ({timestamp: 40, name: 'V000000000040_history.js', username: 'tester', startedAt: 4, finishedAt: 5}),
    }]})}),
  });
  await assert.rejects(
    service.getAllExecuted(),
    {name: 'TypeError', message: 'Firestore migration history document ID does not match its timestamp.'}
  );
});

test('FirestoreMigrationRecords propagates duplicate timestamp conflicts', async () => {
  const service = new FirestoreMigrationRecords({
    doc: () => ({create: async () => { throw new Error('already exists'); }}),
  });
  const details = {timestamp: 40, name: 'V000000000040_duplicate.js', username: 'tester', startedAt: 4, finishedAt: 5};

  await assert.rejects(service.save(details), {message: 'already exists'});
});
