import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const packageJson = JSON.parse(
    readFileSync(resolve(repositoryRoot, 'package.json'), 'utf8')
);
const packageLock = JSON.parse(
    readFileSync(resolve(repositoryRoot, 'package-lock.json'), 'utf8')
);
const coverageConfig = JSON.parse(
    readFileSync(resolve(repositoryRoot, '.nycrc'), 'utf8')
);
const unitMochaConfig = JSON.parse(
    readFileSync(resolve(repositoryRoot, '.mocharc.json'), 'utf8')
);
const integrationMochaConfig = JSON.parse(
    readFileSync(resolve(repositoryRoot, '.mocharc.integration.json'), 'utf8')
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
    assert.equal(Object.hasOwn(packageJson.devDependencies, 'c8'), false);
    assert.match(packageJson.devDependencies.nyc, /^\^18\./);
    assert.match(packageJson.devDependencies.mocha, /^\^12\./);
    assert.match(packageJson.devDependencies.chai, /^\^4\./);
    assert.equal(packageJson.devDependencies.husky, '9.1.7');
    assert.equal(packageLock.packages[''].devDependencies.nyc, packageJson.devDependencies.nyc);
    assert.equal(packageLock.packages[''].devDependencies.mocha, packageJson.devDependencies.mocha);
    assert.equal(packageLock.packages[''].devDependencies.chai, packageJson.devDependencies.chai);
    assert.equal(packageLock.packages[''].devDependencies.husky, packageJson.devDependencies.husky);
});

test('strict coverage gate is local and covers executable adapter output', () => {
    const preCommit = readFileSync(resolve(repositoryRoot, '.husky/pre-commit'), 'utf8');
    const workflow = readFileSync(resolve(repositoryRoot, '.github/workflows/test.yml'), 'utf8');

    assert.equal(packageJson.scripts.prepare, 'husky');
    assert.match(preCommit, /npm run test:coverage:strict/);
    assert.match(preCommit, /npm run typecheck/);
    assert.match(preCommit, /npm run build/);
    assert.match(preCommit, /npm run lint/);
    assert.match(preCommit, /npm run test:scripts/);
    assert.match(packageJson.scripts['test:coverage:strict'], /nyc report --check-coverage --lines 100 --functions 100 --branches 100 --statements 100/);
    assert.match(packageJson.scripts['test:coverage:unit'], /nyc mocha/);
    assert.match(packageJson.scripts['test:coverage:integration'], /run-firestore-integration\.mjs/);
    assert.deepEqual(coverageConfig.include, ['src/**/*.ts']);
    assert.ok(coverageConfig.exclude.includes('src/interface/**/*.ts'));
    assert.equal(coverageConfig['report-dir'], 'reports/coverage');
    assert.deepEqual(unitMochaConfig.spec, ['test/unit/**/*.test.ts']);
    assert.deepEqual(integrationMochaConfig.spec, ['test/integration/**/*.test.ts']);
    assert.match(packageJson.scripts.test, /npm run test:unit/);
    assert.match(packageJson.scripts.test, /npm run test:integration/);
    assert.doesNotMatch(workflow, /test:coverage:strict/);
});

test('Coveralls reports the supported LCOV output without a CI coverage threshold', () => {
    const workflow = readFileSync(resolve(repositoryRoot, '.github/workflows/test.yml'), 'utf8');
    const readme = readFileSync(resolve(repositoryRoot, 'README.md'), 'utf8');

    assert.match(workflow, /if: matrix\.node-version == '22'[\s\S]*?run: npm run test:coverage/);
    assert.match(workflow, /uses: actions\/upload-artifact@v7/);
    assert.match(workflow, /uses: coverallsapp\/github-action@v2/);
    assert.match(workflow, /github-token: \$\{\{ secrets\.GITHUB_TOKEN \}\}/);
    assert.match(workflow, /file: reports\/coverage\/lcov\.info/);
    assert.match(workflow, /fail-on-error: false/);
    assert.match(workflow, /continue-on-error: true/);
    assert.doesNotMatch(workflow, /COVERALLS_REPO_TOKEN/);
    assert.match(readme, /coveralls\.io\/repos\/github\/migration-script-runner\/msr-firestore\/badge\.svg\?branch=main/);
    assert.match(readme, /coveralls\.io\/github\/migration-script-runner\/msr-firestore\?branch=main/);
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
