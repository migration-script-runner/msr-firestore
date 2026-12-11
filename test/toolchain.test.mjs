import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageJson = JSON.parse(
    readFileSync(resolve(repositoryRoot, 'package.json'), 'utf8')
);
const packageLock = JSON.parse(
    readFileSync(resolve(repositoryRoot, 'package-lock.json'), 'utf8')
);

test('package identity and repository metadata agree', () => {
    assert.equal(packageJson.name, '@migration-script-runner/firestore');
    assert.equal(packageJson.version, '1.0.0');
    assert.equal(packageJson.type, 'commonjs');
    assert.deepEqual(packageJson.files, ['dist', 'LICENSE', 'README.md']);
    assert.equal(
        packageJson.repository.url,
        'git+https://github.com/migration-script-runner/msr-firestore.git'
    );
    assert.equal(
        packageJson.bugs.url,
        'https://github.com/migration-script-runner/msr-firestore/issues'
    );
});

test('runtime and database dependencies match the support decisions', () => {
    assert.equal(packageJson.engines.node, '^22.0.0 || ^24.0.0 || ^26.0.0');
    assert.match(packageJson.scripts.build, /^npm run clean && /);
    assert.match(packageJson.scripts.test, /npm run lint/);
    assert.equal(packageJson.dependencies['@google-cloud/firestore'], '9.4.1');
    assert.equal(packageJson.dependencies['@migration-script-runner/core'], '^1.0.0');
    assert.equal(Object.hasOwn(packageJson.dependencies, 'firebase-admin'), false);
    assert.equal(packageLock.lockfileVersion, 3);
    assert.equal(packageLock.packages[''].name, packageJson.name);
    assert.equal(packageLock.packages[''].version, packageJson.version);
    assert.equal(packageLock.packages[''].engines.node, packageJson.engines.node);
    assert.deepEqual(packageLock.packages[''].dependencies, packageJson.dependencies);
});

test('package exports its compiled Firestore adapter API', () => {
    const entry = packageJson.exports['.'];
    assert.equal(packageJson.main, entry.require);
    assert.equal(packageJson.types, entry.types);
    assert.equal(entry.require, './dist/index.js');
    assert.equal(entry.types, './dist/index.d.ts');
    assert.equal(existsSync(resolve(repositoryRoot, entry.require)), true);
    assert.equal(existsSync(resolve(repositoryRoot, entry.types)), true);

    const require = createRequire(import.meta.url);
    const adapter = require(packageJson.name);
    assert.deepEqual(Object.keys(adapter).sort(), [
        'FirestoreConfig',
        'FirestoreDB',
        'FirestoreRunner',
    ]);
    assert.equal(typeof adapter.FirestoreConfig, 'function');
    assert.equal(typeof adapter.FirestoreDB, 'function');
    assert.equal(typeof adapter.FirestoreRunner, 'function');
});
