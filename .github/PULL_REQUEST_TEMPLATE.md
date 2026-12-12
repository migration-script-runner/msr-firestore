## Issue context

Summarize the tracked issue or decision. Link the issue using the pull request's **Development** field; do not add a `Closes #...` line here.

## Summary

Describe what changed and why. This repository targets Cloud Firestore, not Firebase Realtime Database. Check changes against [SUPPORT-MATRIX.md](https://github.com/migration-script-runner/msr-firestore/blob/main/SUPPORT-MATRIX.md) where relevant.

## Type of change

- [ ] Bug fix
- [ ] Feature
- [ ] Documentation
- [ ] Refactoring or maintenance
- [ ] Breaking change (include migration guidance)

## Validation

List the checks run and their results. Select only checks relevant to this change:

- [ ] `npm run build`
- [ ] `npm run lint`
- [ ] `npm test` (includes unit tests and isolated Firestore Emulator integration tests)
- [ ] `npm run test:coverage`
- [ ] `npm run test:coverage:strict` (local 100% coverage gate)

For integration testing, identify the Firestore Emulator version and Node.js version used. Never use or share production credentials in routine tests.

## Checklist

- [ ] Tests cover changed behavior where applicable.
- [ ] User-facing documentation is updated where applicable.
- [ ] Commits use `#<issue number>: <imperative title>` and explain what changed and why.
- [ ] The related issue is linked through the pull request's **Development** field.
