# Native array reindexing — rc.3

Baseline: readable-engine refactor commit `fd3ad1d32359b0f19297f0033e8d649d62e8129f`, before the native row identity change. Candidate: the rc.3 row identity implementation. Native 500-row forms, four required text inputs per row. Same host, Chromium 158.0.8127.0, Node 24.24.0, React 19.2.7. Five fresh paired observations with the ordering reversed every other pair; no concurrent builds. All payload/validation checks passed. [Raw observations](native-row-reindex-rc.3.json).

| Metric | Before (median) | After (median) | Change |
| --- | ---: | ---: | ---: |
| Ready | 569.9 ms | 636.3 ms | +11.7% |
| Append | 550.0 ms | 487.3 ms | -11.4% |
| Remove first row | 2,026.0 ms | 1,178.8 ms | -41.8% |
| Valid submit | 280.8 ms | 258.2 ms | -8.0% |
| Post-GC heap delta (MiB) | 17.0 MiB | 17.1 MiB | +0.6% |

Every measured first-row removal was faster after the fix. Median mount and heap increased modestly, and individual append timings were variable. Do not infer a universal speedup for all workloads. Custom, dynamic, layout, and nested fields keep path-bound keys; this specifically avoids unnecessary remounts for static native scalars. The existing CI budgets and cross-browser correctness matrix remain unchanged.

Reproduce with the paired build instructions in [benchmark methodology](../README.md). Set `BENCH_SIZES=`, `BENCH_ARRAY_ROWS=500`, `BENCH_STRESS=0` and `BENCH_ARRAY_STRESS_PAIRS=0`. Repeat five times, alternating the order of `BENCH_ENGINES=autoforma-before,autoforma` and `BENCH_ENGINES=autoforma,autoforma-before`. The raw samples were collected before bumping the package metadata version to rc.3.
