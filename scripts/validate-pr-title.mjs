import {isValidPullRequestTitle} from './pr-title-validation.mjs';
import process from 'node:process';

const author = process.env.PR_AUTHOR ?? '';
const title = process.env.PR_TITLE ?? '';

if (isValidPullRequestTitle(title, author)) {
    if (author === 'dependabot[bot]') {
        process.stdout.write('Skipping title convention for generated Dependabot PR titles.\n');
    }
} else {
    process.stderr.write(`PR title must use "#<issue number>: <imperative title>"; received: ${title}\n`);
    process.exitCode = 1;
}
