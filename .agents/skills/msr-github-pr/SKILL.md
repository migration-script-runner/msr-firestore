---
name: msr-github-pr
description: Use when inspecting or updating MSR Firestore issues and task pull requests, including labels, milestones, assignees, and Development links.
---

# MSR Firestore GitHub issue and pull request workflow

Follow [AGENTS.md](../../../AGENTS.md). The helper implements the repeatable PR metadata and Development-link steps; do not recreate that logic manually.

## Before running the helper

1. Run every `gh` command only from the root of this Firestore checkout. Before each invocation, verify `pwd` equals `git rev-parse --show-toplevel`. The helper enforces this check before every `gh` call.
2. From the repository root, inspect the issue description and comments, state, assignee, labels, milestone, and linked PRs. Check related issues for dependencies, overlap, and stale scope.
3. Confirm the target branch from the issue and release plan. A versioned milestone alone does not imply a release branch.
4. Confirm GitHub CLI authentication from the repository root with `gh auth status --hostname github.com`. Never print or paste tokens.
5. Ensure the task branch is pushed and the local checkout is clean and at the same commit as origin/head.
6. Prepare a PR body file explaining changes and validation. Do not include a closing keyword such as “Closes #<issue>”; the helper creates the Development relationship.

## Create or update a task PR

Only run after explicit user authorization:

~~~bash
node .agents/skills/msr-github-pr/scripts/manage-pr.mjs \
  --issue <issue-number> \
  --base <approved-target-branch> \
  --title "#<issue-number>: <imperative title>" \
  --body-file <path-to-pr-body>
~~~

The helper reads the canonical GitHub repository slug from this checkout's `package.json`, obtains the actual repository with `gh repo view`, and stops if they differ. It requires the repository root, checks that the explicit base exists, and refuses dirty or unpushed task branches, duplicate closed PRs, and non-draft existing PRs. It creates new PRs as drafts, copies the issue's assignee, labels, and milestone, then links the issue through GitHub GraphQL's Development relationship and verifies the PR metadata. The helper never merges or closes issues.

The helper does not commit, push, merge, or close issues. Do not merge unless asked. Close an issue only after merge and a separate user request.
