import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {createRequire} from 'node:module';
import process from 'node:process';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const projectId = 'demo-msr-firestore-integration';
const emulatorVersion = '1.22.0';
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const firebasePackageMain = require.resolve('firebase-tools');
const firebaseCli = resolve(dirname(firebasePackageMain), 'bin/firebase.js');
const isolatedCloudSdkConfig = mkdtempSync(join(tmpdir(), 'msr-firestore-emulator-'));
const environment = {
  ...process.env,
  CLOUDSDK_CONFIG: isolatedCloudSdkConfig,
  FIREBASE_DEBUG_PATH: join(isolatedCloudSdkConfig, 'firebase-debug.log'),
  FIRESTORE_EMULATOR_VERSION: emulatorVersion,
  MSR_FIRESTORE_INTEGRATION: 'true',
};

for (const variable of [
  'FIRESTORE_EMULATOR_HOST',
  'FIREBASE_TOKEN',
  'FIREBASE_CONFIG',
  'GCLOUD_PROJECT',
  'GOOGLE_APPLICATION_CREDENTIALS',
  'GOOGLE_CLOUD_PROJECT',
]) {
  delete environment[variable];
}

let result;
try {
  result = spawnSync(process.execPath, [
    firebaseCli,
    'emulators:exec',
    '--only',
    'firestore',
    '--project',
    projectId,
    '--config',
    resolve(repositoryRoot, 'firebase.json'),
    `node --test "${resolve(repositoryRoot, 'test/integration/firestore-emulator.test.mjs')}" "${resolve(repositoryRoot, 'test/integration/firestore-runner.test.mjs')}" "${resolve(repositoryRoot, 'test/integration/firestore-cli.test.mjs')}"`,
  ], {
    cwd: isolatedCloudSdkConfig,
    env: environment,
    stdio: 'inherit',
  });
} finally {
  rmSync(isolatedCloudSdkConfig, {recursive: true, force: true});
}

if (result.error) {
  throw result.error;
}

process.exitCode = result.status ?? 1;
