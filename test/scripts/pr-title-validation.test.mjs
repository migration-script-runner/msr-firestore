import assert from 'node:assert/strict';
import test from 'node:test';
import {isValidPullRequestTitle} from '../../scripts/pr-title-validation.mjs';

test('accepts an issue-linked imperative title from a project contributor', () => {
    assert.equal(isValidPullRequestTitle('#6: Add GitHub Actions workflows', 'vlavrynovych'), true);
});

test('rejects titles without the issue-linked format from a project contributor', () => {
    assert.equal(isValidPullRequestTitle('Add GitHub Actions workflows', 'vlavrynovych'), false);
});

test('exempts generated Dependabot titles from the project title format', () => {
    assert.equal(isValidPullRequestTitle('Bump package from 1.2.3 to 1.2.4', 'dependabot[bot]'), true);
});
