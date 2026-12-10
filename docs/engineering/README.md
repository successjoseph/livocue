# Engineering

Read the relevant file here before making a non-trivial change.

Documents are written as code starts, so they are never added to an inconsistent codebase.

| File | When |
|---|---|
| Coding standards and definition of done | Start of Phase 1 |
| Branching policy | Start of Phase 1 |
| [Environment and configuration reference](environment.md) | Written |
| Shared values: plan limits, matcher and follower thresholds, live AI limits, speech languages | Written, in `src/lib/config.ts` |
| CI and pre-commit hook: secrets check, build, tests | Written, in `.github/workflows/ci.yml` and `.githooks/pre-commit`. `npm install` turns the hook on |
| API reference, generated from the code where possible | End of Phase 2 |
