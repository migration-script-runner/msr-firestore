import {expect} from 'chai';
import {Firestore} from '@google-cloud/firestore';
import type {CollectionReference, DocumentReference, Transaction} from '@google-cloud/firestore';
import {userInfo} from 'node:os';
import {BackupMode, TransactionMode, RollbackStrategy} from '@migration-script-runner/core';
import type {IFirestoreDB} from '../../src/interface/IFirestoreDB';
import {FirestoreConfig} from '../../src/model/FirestoreConfig';
import {FirestoreDB} from '../../src/service/FirestoreDB';
import {FirestoreHandler} from '../../src/service/FirestoreHandler';
import {FirestoreMigrationRecords} from '../../src/service/FirestoreMigrationRecords';
import {FirestoreSchemaVersion} from '../../src/service/FirestoreSchemaVersion';
import {version} from '../../package.json';

const unsupportedConfigMessage = 'Firestore adapter requires transaction.mode NONE, backupMode MANUAL, rollbackStrategy NONE, and locking disabled.';

describe('FirestoreConfig', () => {
  it('defaults to supported Core transaction, backup, rollback, and locking modes', () => {
    const config = new FirestoreConfig();

    expect(config.tableName).to.equal('msr_migrations');
    expect(config.transaction.mode).to.equal(TransactionMode.NONE);
    expect(config.backupMode).to.equal(BackupMode.MANUAL);
    expect(config.rollbackStrategy).to.equal(RollbackStrategy.NONE);
    expect(config.locking.enabled).to.equal(false);
  });
});

describe('FirestoreHandler', () => {
  it('rejects unsupported Core modes before creating a handler', async () => {
    const unsupportedConfigs = [
      {name: 'Core-managed transaction mode', configure: (config: FirestoreConfig) => { config.transaction.mode = TransactionMode.PER_MIGRATION; }},
      {name: 'full backup mode', configure: (config: FirestoreConfig) => { config.backupMode = BackupMode.FULL; }},
      {name: 'backup rollback strategy', configure: (config: FirestoreConfig) => { config.rollbackStrategy = RollbackStrategy.BACKUP; }},
      {name: 'enabled locking', configure: (config: FirestoreConfig) => { config.locking.enabled = true; }},
    ];

    for (const scenario of unsupportedConfigs) {
      const config = new FirestoreConfig();
      scenario.configure(config);

      await expect(FirestoreHandler.getInstance(config))
        .to.be.rejectedWith(TypeError, unsupportedConfigMessage, scenario.name);
    }
  });

  it('uses the shared MSR Firestore runner name and manifest version', async () => {
    const handler = await FirestoreHandler.getInstance(new FirestoreConfig());
    try {
      expect(handler.getName()).to.equal('MSR Firestore Runner');
      expect(handler.getVersion()).to.equal(version);
    } finally {
      await handler.db.close();
    }
  });
});

describe('FirestoreDB', () => {
  it('reports connection failures without throwing', async () => {
    class FailingFirestore extends Firestore {
      override async listCollections(): Promise<CollectionReference[]> {
        throw new Error('connection refused');
      }
    }

    const db = new FirestoreDB(new FailingFirestore({projectId: 'demo-msr-unit'}));
    expect(await db.checkConnection()).to.equal(false);
    await db.close();
  });

  it('reports a responsive client as connected', async () => {
    class ResponsiveFirestore extends Firestore {
      override async listCollections(): Promise<CollectionReference[]> {
        return [];
      }
    }

    const db = new FirestoreDB(new ResponsiveFirestore({projectId: 'demo-msr-unit'}));
    expect(await db.checkConnection()).to.equal(true);
    await db.close();
  });

  it('delegates transaction, collection, document, and close operations', async () => {
    const transactionResult = {committed: true};
    const collectionReference = {path: 'migrations'} as CollectionReference;
    const documentReference = {path: 'migrations/1'} as DocumentReference;
    let receivedCallback: ((transaction: Transaction) => Promise<unknown>) | undefined;
    let receivedCollection: string | undefined;
    let receivedDocument: string | undefined;
    let terminated = false;
    const firestore = {
      runTransaction: async <T>(callback: (transaction: Transaction) => Promise<T>) => {
        receivedCallback = callback;
        return callback({} as Transaction);
      },
      collection: (path: string) => {
        receivedCollection = path;
        return collectionReference;
      },
      doc: (path: string) => {
        receivedDocument = path;
        return documentReference;
      },
      terminate: async () => {
        terminated = true;
      },
    } as Firestore;
    const db = new FirestoreDB(firestore);
    const callback = async (): Promise<typeof transactionResult> => transactionResult;

    expect(await db.runTransaction(callback)).to.equal(transactionResult);
    expect(receivedCallback).to.equal(callback);
    expect(db.collection('migrations')).to.equal(collectionReference);
    expect(receivedCollection).to.equal('migrations');
    expect(db.doc('migrations/1')).to.equal(documentReference);
    expect(receivedDocument).to.equal('migrations/1');
    await db.close();
    expect(terminated).to.equal(true);
  });
});

describe('FirestoreSchemaVersion', () => {
  it('validates lazy collection setup and checks initialization', async () => {
    let queriedCollection: string | undefined;
    let limitValue: number | undefined;
    let isEmpty = false;
    const db = {
      collection(name: string) {
        queriedCollection = name;
        return {limit(value: number) { limitValue = value; return {get: async () => ({empty: isEmpty})}; }};
      },
    } as IFirestoreDB;
    const schema = new FirestoreSchemaVersion(db, 'history');

    expect(await schema.createTable('history')).to.equal(true);
    expect(await schema.validateTable('history')).to.equal(true);
    expect(await schema.isInitialized('history')).to.equal(true);
    expect(queriedCollection).to.equal('history');
    expect(limitValue).to.equal(1);
    isEmpty = true;
    expect(await schema.isInitialized('history')).to.equal(false);
    await expect(schema.validateTable('nested/history')).to.be.rejectedWith(
      TypeError,
      'Firestore migration history must use a non-empty collection name without "/".'
    );
    await expect(schema.createTable('  ')).to.be.rejectedWith(
      TypeError,
      'Firestore migration history must use a non-empty collection name without "/".'
    );
  });
});

describe('FirestoreMigrationRecords', () => {
  it('persists metadata and reads records in numeric timestamp order', async () => {
    const records = [
      {timestamp: 20, name: 'V000000000020_second.js', username: 'tester', startedAt: 2, finishedAt: 3, result: 'done', checksum: 'abc', dryRun: false},
      {timestamp: 10, name: 'V000000000010_first.js', username: 'tester', startedAt: 1, finishedAt: 2},
    ];
    let createdId: string | undefined;
    let createdValue: Record<string, unknown> = {};
    const collection = {
      path: 'history',
      doc(id: string) {
        return {
          create: async (value: Record<string, unknown>) => { createdId = id; createdValue = value; },
          delete: async () => { createdId = id; },
        };
      },
      orderBy(field: string, direction: 'asc' | 'desc') {
        expect(field).to.equal('timestamp');
        expect(direction).to.equal('asc');
        return {
          get: async () => ({docs: [...records]
            .sort((left, right) => left.timestamp - right.timestamp)
            .map((value) => ({id: String(value.timestamp), data: () => value}))}),
        };
      },
    };
    const service = new FirestoreMigrationRecords(collection);

    await service.save(records[0]);
    expect(createdId).to.equal('20');
    expect(createdValue).to.deep.equal(records[0]);
    const loaded = await service.getAllExecuted();
    expect(loaded.map((record) => record.timestamp)).to.deep.equal([10, 20]);
    expect(loaded[0].filepath).to.equal('');
    await service.remove(20);
    expect(createdId).to.equal('20');

    await service.save({timestamp: 30, name: 'V000000000030_no_optional_fields.js', username: '', startedAt: 3, finishedAt: 4});
    expect(createdId).to.equal('30');
    expect(createdValue?.username).to.equal(userInfo().username || 'unknown');
    expect(Object.hasOwn(createdValue, 'result')).to.equal(false);
    expect(Object.hasOwn(createdValue, 'checksum')).to.equal(false);
    expect(Object.hasOwn(createdValue, 'dryRun')).to.equal(false);

    let fallbackId: string | undefined;
    let fallbackValue: Record<string, unknown> = {};
    const fallbackCollection = {
      path: 'history',
      doc(id: string) {
        return {
          create: async (value: Record<string, unknown>) => { fallbackId = id; fallbackValue = value; },
          delete: async () => undefined,
        };
      },
      orderBy: () => ({get: async () => ({docs: []})}),
    };
    const fallbackService = new FirestoreMigrationRecords(fallbackCollection, () => '');
    await fallbackService.save({timestamp: 31, name: 'V000000000031_unknown_user.js', username: '', startedAt: 3, finishedAt: 4});
    expect(fallbackId).to.equal('31');
    expect(fallbackValue?.username).to.equal('unknown');
  });

  it('rejects malformed stored history fields with a typed error', async () => {
    const validRecord = {timestamp: 41, name: 'V000000000041_history.js', username: 'tester', startedAt: 4, finishedAt: 5};
    const invalidRecords: Array<[string, unknown]> = [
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
      const collection = {
        path: 'history',
        doc: () => ({create: async () => undefined, delete: async () => undefined}),
        orderBy: () => ({get: async () => ({docs: [{id: '41', data: () => record}]})}),
      };
      const service = new FirestoreMigrationRecords(collection);

      await expect(service.getAllExecuted()).to.be.rejectedWith(
        TypeError,
        'Firestore migration history contains an invalid record.',
        name
      );
    }
  });

  it('rejects a history document ID that differs from its timestamp', async () => {
    const collection = {
      path: 'history',
      doc: () => ({create: async () => undefined, delete: async () => undefined}),
      orderBy: () => ({get: async () => ({docs: [{
        id: '41',
        data: () => ({timestamp: 40, name: 'V000000000040_history.js', username: 'tester', startedAt: 4, finishedAt: 5}),
      }]})}),
    };
    const service = new FirestoreMigrationRecords(collection);

    await expect(service.getAllExecuted()).to.be.rejectedWith(
      TypeError,
      'Firestore migration history document ID does not match its timestamp.'
    );
  });

  it('propagates duplicate timestamp conflicts', async () => {
    const collection = {
      path: 'history',
      doc: () => ({create: async () => { throw new Error('already exists'); }, delete: async () => undefined}),
      orderBy: () => ({get: async () => ({docs: []})}),
    };
    const service = new FirestoreMigrationRecords(collection);
    const details = {timestamp: 40, name: 'V000000000040_duplicate.js', username: 'tester', startedAt: 4, finishedAt: 5};

    await expect(service.save(details)).to.be.rejectedWith(Error, 'already exists');
  });
});
