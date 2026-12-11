import {expect} from 'chai';
import {randomUUID} from 'node:crypto';
import {Firestore} from '@google-cloud/firestore';
import process from 'node:process';
import {FirestoreDB} from '../../src';

const projectId = 'demo-msr-firestore-integration';
const emulatorHost = '127.0.0.1:8080';

function assertLocalEmulatorHost(host: string | undefined): void {
  if (host !== emulatorHost) {
    throw new Error(`Refusing Firestore integration test without ${emulatorHost}; received ${host ?? 'no emulator host'}`);
  }
}

describe('Cloud Firestore Emulator smoke tests', () => {
  it('fails closed for missing or non-local emulator endpoints', () => {
    expect(() => assertLocalEmulatorHost(undefined)).to.throw(Error, /no emulator host/);
    expect(() => assertLocalEmulatorHost('firestore.googleapis.com:443')).to.throw(Error, /Refusing Firestore integration test/);
    expect(() => assertLocalEmulatorHost('127.0.0.1:8081')).to.throw(Error, /127\.0\.0\.1:8080/);
  });

  it('connects to the demo emulator and cleans up its unique fixture', async function() {
    if (process.env.MSR_FIRESTORE_INTEGRATION !== 'true') this.skip();

    assertLocalEmulatorHost(process.env.FIRESTORE_EMULATOR_HOST);
    expect(projectId).to.match(/^demo-/);
    expect(process.env.GOOGLE_APPLICATION_CREDENTIALS).to.equal(undefined);
    expect(process.env.FIREBASE_TOKEN).to.equal(undefined);
    expect(process.env.GOOGLE_CLOUD_PROJECT).to.equal(undefined);
    expect(process.env.CLOUDSDK_CONFIG ?? '').to.match(/msr-firestore-emulator-/);

    const db = new FirestoreDB(new Firestore({projectId}));
    const fixtureId = randomUUID();
    const fixture = db.collection('_msr_integration_smoke').doc(fixtureId);
    const data = {fixtureId, projectId, purpose: 'local-emulator-smoke-test'};

    try {
      expect(await db.checkConnection()).to.equal(true);
      await fixture.create(data);
      const snapshot = await fixture.get();

      expect(snapshot.exists).to.equal(true);
      expect(snapshot.data()).to.deep.equal(data);
    } finally {
      try {
        await fixture.delete();
      } finally {
        await db.close();
      }
    }
  });
});
