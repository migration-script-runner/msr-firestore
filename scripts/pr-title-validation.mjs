export function isValidPullRequestTitle(title, author) {
    if (author === 'dependabot[bot]') {
        return true;
    }

    return /^#[1-9]\d*: .+\S$/.test(title);
}
