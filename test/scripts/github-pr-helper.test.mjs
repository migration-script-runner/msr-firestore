import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fileURLToPath, URL} from 'node:url';
import {
    assertDraftPullRequest,
    assertRepositoryIdentity,
    parseGitHubRepositorySlug,
    runGitHubCommand,
    validateRepositoryRoot
} from '../../.agents/skills/msr-github-pr/scripts/manage-pr.mjs';

test('derives the canonical Firestore repository from npm metadata URLs', () => {
    assert.equal(
        parseGitHubRepositorySlug('git+https://github.com/migration-script-runner/msr-firestore.git'),
        'migration-script-runner/msr-firestore'
    );
    assert.equal(
        parseGitHubRepositorySlug('git@github.com:migration-script-runner/msr-firestore.git'),
        'migration-script-runner/msr-firestore'
    );
});

test('rejects non-GitHub or malformed package repository URLs', () => {
    assert.throws(
        () => parseGitHubRepositorySlug('https://example.com/migration-script-runner/msr-firestore'),
        TypeError,
        /github\.com repository/
    );
    assert.throws(
        () => parseGitHubRepositorySlug('https://github.com/migration-script-runner'),
        TypeError,
        /owner and repository/
    );
});

test('accepts the repository reported by GitHub when it matches package metadata', () => {
    const packagePath = new URL('../../package.json', import.meta.url);
    const packageJson = JSON.parse(readFileSync(fileURLToPath(packagePath), 'utf8'));
    const packageRepository = parseGitHubRepositorySlug(packageJson.repository.url);

    assert.equal(packageRepository, 'migration-script-runner/msr-firestore');
    assert.doesNotThrow(() => assertRepositoryIdentity(packageRepository, 'migration-script-runner/msr-firestore'));
});

test('rejects a GitHub repository that differs from this checkout package metadata', () => {
    assert.throws(
        () => assertRepositoryIdentity(
            'migration-script-runner/msr-firestore',
            'migration-script-runner/msr-firebase'
        ),
        Error,
        /does not match package metadata/
    );
});

test('accepts gh operations only when the current directory is the repository root', () => {
    assert.doesNotThrow(() => validateRepositoryRoot('/workspace/msr-firestore', '/workspace/msr-firestore'));
    assert.throws(
        () => validateRepositoryRoot('/workspace/msr-firestore/subdir', '/workspace/msr-firestore'),
        Error,
        /MSR Firestore repository root/
    );
});

test('checks the repository root before invoking a GitHub command', () => {
    let wasInvoked = false;
    const execute = () => {
        wasInvoked = true;
        return 'called';
    };

    assert.throws(
        () => runGitHubCommand(['repo', 'view'], {
            currentDirectory: '/workspace/msr-firestore/subdir',
            repositoryRoot: '/workspace/msr-firestore',
            execute
        }),
        Error,
        /MSR Firestore repository root/
    );
    assert.equal(wasInvoked, false);
});

test('invokes a GitHub command when already at this repository root', () => {
    const args = ['repo', 'view'];
    const result = runGitHubCommand(args, {
        currentDirectory: '/workspace/msr-firestore',
        repositoryRoot: '/workspace/msr-firestore',
        execute: receivedArgs => receivedArgs.join(' ')
    });

    assert.equal(result, 'repo view');
});

test('requires task PRs managed by the helper to remain draft', () => {
    assert.doesNotThrow(() => assertDraftPullRequest({number: 42, isDraft: true}));
    assert.throws(
        () => assertDraftPullRequest({number: 42, isDraft: false}),
        Error,
        /PR #42 is not a draft/
    );
});
