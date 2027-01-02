---
title: Add tests where the suite is too thin to trust
priority: p3
section: charts
topics:
    - coverage
    - test
---
Baseline audit found 7 test files for 12 sources. Cover the logic that changes most (by git log) first; do not add tests for generated or trivial code. Acceptance: the changed-most files have a logic test.

Moved from ralvaskills#q8vbf8.

**2027-01-02 done:** Added missing logic coverage on top-changed files (`src/core/bar.test.ts`, `src/core/sma.test.ts`, `src/core/candle.test.ts`). `typecheck`, `lint`, and `test` (8 files, 45 tests) pass.
