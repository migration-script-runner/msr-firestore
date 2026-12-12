import assert from 'node:assert/strict';
import test from 'node:test';
import {parseArguments} from '../../.agents/skills/msr-sonar-report/scripts/get-sonar-report.mjs';

test('requires an explicit verified SonarCloud project and organization', () => {
    assert.throws(
        () => parseArguments(['--pr', '12'], {}),
        TypeError,
        /verified SonarCloud project key/
    );
    assert.throws(
        () => parseArguments(['--pr', '12', '--project', 'verified-project'], {}),
        TypeError,
        /verified SonarCloud organization/
    );
});

test('accepts explicitly supplied SonarCloud identifiers without adapter defaults', () => {
    const options = parseArguments([
        '--pr', '12',
        '--project', 'verified-project',
        '--organization', 'verified-organization'
    ], {});

    assert.equal(options.pullRequestNumber, 12);
    assert.equal(options.projectKey, 'verified-project');
    assert.equal(options.organization, 'verified-organization');
});

test('accepts verified SonarCloud identifiers from environment variables', () => {
    const options = parseArguments(['--pr', '12'], {
        SONAR_PROJECT_KEY: 'verified-project',
        SONAR_ORGANIZATION: 'verified-organization'
    });

    assert.equal(options.projectKey, 'verified-project');
    assert.equal(options.organization, 'verified-organization');
});
