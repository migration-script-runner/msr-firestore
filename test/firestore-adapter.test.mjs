import assert from 'node:assert/strict';
import {Firestore} from '@google-cloud/firestore';
import {userInfo} from 'node:os';
import {createRequire} from 'node:module';
import {BackupMode, TransactionMode, RollbackStrategy} from '@migration-script-runner/core';
import {test} from 'node:test';
import {FirestoreConfig, FirestoreDB} from '../dist/index.js';
import {FirestoreHandler} from '../dist/service/FirestoreHandler.js';
import {FirestoreMigrationRecords} from '../dist/service/FirestoreMigrationRecords.js';
import {FirestoreSchemaVersion} from '../dist/service/FirestoreSchemaVersion.js';

const require = createRequire(import.meta.url);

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
    assert.equal(handler.getVersion(), require('../package.json').version);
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

test('FirestoreDB delegates transaction, collection, document, and close operations', async () => {
  const transactionResult = {committed: true};
  const collectionReference = {path: 'migrations'};
  const documentReference = {path: 'migrations/1'};
  let receivedCallback;
  let receivedCollection;
  let receivedDocument;
  let terminated = false;
  const firestore = {
    runTransaction(callback) {
      receivedCallback = callback;
      return Promise.resolve(transactionResult);
    },
    collection(path) {
      receivedCollection = path;
      return collectionReference;
    },
    doc(path) {
      receivedDocument = path;
      return documentReference;
    },
    async terminate() {
      terminated = true;
    },
  };
  const db = new FirestoreDB(firestore);
  const callback = async () => 'result';

  assert.equal(await db.runTransaction(callback), transactionResult);
  assert.equal(receivedCallback, callback);
  assert.equal(db.collection('migrations'), collectionReference);
  assert.equal(receivedCollection, 'migrations');
  assert.equal(db.doc('migrations/1'), documentReference);
  assert.equal(receivedDocument, 'migrations/1');
  await db.close();
  assert.equal(terminated, true);
});

test('FirestoreSchemaVersion validates lazy collection setup and checks initialization', async () => {
  let queriedCollection;
  let limitValue;
  let isEmpty = false;
  const db = {
    collection(name) {
      queriedCollection = name;
      return {limit(value) { limitValue = value; return {get: async () => ({empty: isEmpty})}; }};
    },
  };
  const schema = new FirestoreSchemaVersion(db, 'history');

  assert.equal(await schema.createTable('history'), true);
  assert.equal(await schema.validateTable('history'), true);
  assert.equal(await schema.isInitialized('history'), true);
  assert.equal(queriedCollection, 'history');
  assert.equal(limitValue, 1);
  isEmpty = true;
  assert.equal(await schema.isInitialized('history'), false);
  await assert.rejects(
    schema.validateTable('nested/history'),
    {name: 'TypeError', message: 'Firestore migration history must use a non-empty collection name without "/".'}
  );
  await assert.rejects(
    schema.createTable('  '),
    {name: 'TypeError', message: 'Firestore migration history must use a non-empty collection name without "/".'}
  );
});

test('FirestoreMigrationRecords persists metadata and reads numeric query order', async () => {
  const records = [
    {timestamp: 20, name: 'V000000000020_second.js', username: 'tester', startedAt: 2, finishedAt: 3, result: 'done', checksum: 'abc', dryRun: false},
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

  await service.save({timestamp: 30, name: 'V000000000030_no_optional_fields.js', username: '', startedAt: 3, finishedAt: 4});
  assert.equal(createdId, '30');
  assert.equal(createdValue.username, userInfo().username || 'unknown');
  assert.equal(Object.hasOwn(createdValue, 'result'), false);
  assert.equal(Object.hasOwn(createdValue, 'checksum'), false);
  assert.equal(Object.hasOwn(createdValue, 'dryRun'), false);

  const fallbackService = new FirestoreMigrationRecords({
    doc(id) {
      return {create: async (value) => { createdId = id; createdValue = value; }};
    },
  }, () => '');
  await fallbackService.save({timestamp: 31, name: 'V000000000031_unknown_user.js', username: '', startedAt: 3, finishedAt: 4});
  assert.equal(createdId, '31');
  assert.equal(createdValue.username, 'unknown');
});

test('FirestoreMigrationRecords rejects malformed stored history fields', async (t) => {
  const validRecord = {timestamp: 41, name: 'V000000000041_history.js', username: 'tester', startedAt: 4, finishedAt: 5};
  const invalidRecords = [
    ['null record', null],
    ['array record', []],
    ['primitive record', 41],
    ['timestamp type', {...validRecord, timestamp: '41'}],
    ['name type', {...validRecord, name: 41}],
    ['username type', {...validRecord, username: 41}],
    ['startedAt type', {...validRecord, startedAt: '4'}],
    ['finishedAt type', {...validRecord, finishedAt: '5'}],
    ['result type', {...validRecord, result: 41}],
    ['checksum type', {...validRecord, checksum: 41}],
    ['dryRun type', {...validRecord, dryRun: 'false'}],
  ];

  for (const [name, record] of invalidRecords) {
    await t.test(name, async () => {
      const service = new FirestoreMigrationRecords({
        orderBy: () => ({get: async () => ({docs: [{id: '41', data: () => record}]})}),
      });
      await assert.rejects(
        service.getAllExecuted(),
        {name: 'TypeError', message: 'Firestore migration history contains an invalid record.'}
      );
    });
  }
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
