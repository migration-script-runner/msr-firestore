import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import process from 'node:process';
import {pathToFileURL} from 'node:url';
import {expect} from 'chai';

function runModuleProbe(helperPath: string, probe: string): Record<string, unknown> {
  const helperUrl = pathToFileURL(resolve(process.cwd(), helperPath)).href;
  const source = `import * as helper from ${JSON.stringify(helperUrl)};\n${probe}`;
  const output = execFileSync(process.execPath, ['--input-type=module', '--eval', source], {
    cwd: process.cwd(),
    encoding: 'utf8',
  });
  return JSON.parse(output) as Record<string, unknown>;
}

describe('GitHub pull request helper', () => {
  it('accepts this repository and rejects a different repository or checkout root', () => {
    const result = runModuleProbe('.agents/skills/msr-github-pr/scripts/manage-pr.mjs', `
      import {readFileSync} from 'node:fs';
      import {resolve} from 'node:path';
      const packageJson = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'));
      const packageRepository = helper.parseGitHubRepositorySlug(packageJson.repository.url);
      const errorMessage = (callback) => {
        try { callback(); return ''; } catch (error) { return error.message; }
      };
      let commandExecuted = false;
      const wrongRootError = errorMessage(() => helper.runGitHubCommand([], {
        currentDirectory: resolve(process.cwd(), 'nested'),
        repositoryRoot: process.cwd(),
        execute: () => { commandExecuted = true; }
      }));
      const wrongRepositoryError = errorMessage(() => helper.assertRepositoryIdentity(
        packageRepository,
        'migration-script-runner/msr-firebase'
      ));
      const draftError = errorMessage(() => helper.assertDraftPullRequest({number: 42, isDraft: false}));
      console.log(JSON.stringify({packageRepository, wrongRootError, wrongRepositoryError, draftError, commandExecuted}));
    `);

    expect(result.packageRepository).to.equal('migration-script-runner/msr-firestore');
    expect(result.wrongRootError).to.match(/MSR Firestore repository root/);
    expect(result.wrongRepositoryError).to.match(/does not match package metadata/);
    expect(result.draftError).to.equal('PR #42 is not a draft');
    expect(result.commandExecuted).to.equal(false);
  });

  it('allows the GitHub command wrapper at the repository root', () => {
    const result = runModuleProbe('.agents/skills/msr-github-pr/scripts/manage-pr.mjs', `
      let receivedArguments = [];
      const output = helper.runGitHubCommand(['repo', 'view'], {
        currentDirectory: process.cwd(),
        repositoryRoot: process.cwd(),
        execute: (args) => { receivedArguments = args; return 'ok'; }
      });
      console.log(JSON.stringify({output, receivedArguments}));
    `);

    expect(result.output).to.equal('ok');
    expect(result.receivedArguments).to.deep.equal(['repo', 'view']);
  });
});

describe('SonarCloud report helper', () => {
  it('requires verified project and organization identifiers', () => {
    const result = runModuleProbe('.agents/skills/msr-sonar-report/scripts/get-sonar-report.mjs', `
      const errorMessage = (args) => {
        try { helper.parseArguments(args, {}); return ''; } catch (error) { return error.message; }
      };
      console.log(JSON.stringify({
        missingProject: errorMessage(['--pr', '12']),
        missingOrganization: errorMessage(['--pr', '12', '--project', 'verified-project'])
      }));
    `);

    expect(result.missingProject).to.match(/verified SonarCloud project key/);
    expect(result.missingOrganization).to.match(/verified SonarCloud organization/);
  });

  it('accepts explicit identifiers without repository-specific defaults', () => {
    const result = runModuleProbe('.agents/skills/msr-sonar-report/scripts/get-sonar-report.mjs', `
      const options = helper.parseArguments([
        '--pr', '12', '--project', 'verified-project', '--organization', 'verified-organization'
      ], {});
      const environmentOptions = helper.parseArguments(['--pr', '13'], {
        SONAR_PROJECT_KEY: 'environment-project',
        SONAR_ORGANIZATION: 'environment-organization'
      });
      console.log(JSON.stringify({options, environmentOptions}));
    `);

    expect(result.options).to.deep.equal({
      pullRequestNumber: 12,
      projectKey: 'verified-project',
      organization: 'verified-organization',
      pageSize: 50,
      format: 'markdown',
    });
    expect(result.environmentOptions).to.include({
      projectKey: 'environment-project',
      organization: 'environment-organization',
    });
  });
});
