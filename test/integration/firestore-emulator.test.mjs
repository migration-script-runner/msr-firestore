import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Firestore} from '@google-cloud/firestore';
import process from 'node:process';
import {test} from 'node:test';
import {FirestoreDB} from '../../dist/index.js';

const projectId = 'demo-msr-firestore-integration';
const emulatorHost = '127.0.0.1:8080';

function assertLocalEmulatorHost(host) {
  if (host !== emulatorHost) {
    throw new Error(`Refusing Firestore integration test without ${emulatorHost}; received ${host ?? 'no emulator host'}`);
  }
}

test('fails closed for missing or non-local emulator endpoints', () => {
  assert.throws(() => assertLocalEmulatorHost(undefined), /no emulator host/);
  assert.throws(() => assertLocalEmulatorHost('firestore.googleapis.com:443'), /Refusing Firestore integration test/);
  assert.throws(() => assertLocalEmulatorHost('127.0.0.1:8081'), /127\.0\.0\.1:8080/);
});

test('connects to the demo Firestore emulator and cleans up its unique fixture', {
  skip: process.env.MSR_FIRESTORE_INTEGRATION !== 'true' && 'Run npm run test:integration to start the local emulator',
}, async (t) => {
  assertLocalEmulatorHost(process.env.FIRESTORE_EMULATOR_HOST);
  assert.match(projectId, /^demo-/);
  assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, undefined);
  assert.equal(process.env.FIREBASE_TOKEN, undefined);
  assert.match(process.env.CLOUDSDK_CONFIG ?? '', /msr-firestore-emulator-/);

  const db = new FirestoreDB(new Firestore({projectId}));
  t.after(() => db.close());

  assert.equal(await db.checkConnection(), true);

  const fixtureId = randomUUID();
  const fixture = db.collection('_msr_integration_smoke').doc(fixtureId);
  const data = {fixtureId, projectId, purpose: 'local-emulator-smoke-test'};

  try {
    await fixture.create(data);
    const snapshot = await fixture.get();

    assert.equal(snapshot.exists, true);
    assert.deepEqual(snapshot.data(), data);
  } finally {
    await fixture.delete();
  }
});
