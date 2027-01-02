# Readable engine refactor — local verification

Baseline: Git commit `14cb61491fffa68a42d37126f18da7444be34d31`; candidate: source in this refactor. Both builds use the existing 2.0.0-rc.2 API. The candidate is not an npm release.

Same host, Node 24.24.0, Chromium 158.0.8127.0, React 19.2.7. Full raw samples are available in [engine JSON](readable-engine-core.json) and [browser JSON](readable-engine-browser.json).

## Isolated engine timing

25 alternating samples of five operations after 15 warm-up rounds. Median milliseconds per operation (lower is better).

| Operation | Baseline (ms) | Candidate (ms) | Change |
| --- | ---: | ---: | ---: |
| compile 1000 | 0.86 | 0.66 | -24.1% |
| initialize 1000 flat | 1.40 | 1.05 | -25.2% |
| validate 1000 flat | 2.61 | 1.12 | -57.1% |
| initialize 1000x8 | 5.67 | 2.40 | -57.7% |
| validate 1000x8 | 16.38 | 15.08 | -7.9% |

These are engine-only timings; they exclude React, RHF rendering and browser event scheduling.

## Paired browser measurements

Three alternating measured rounds per size plus one warm-up per build. All payload and validation assertions passed. Median milliseconds (lower is better).

| Fields | Metric | Baseline | Candidate |
| ---: | --- | ---: | ---: |
| 100 | Ready | 86.6 | 66.1 |
| 100 | Input | 17.7 | 23.0 |
| 100 | Valid submit | 21.0 | 24.0 |
| 100 | Invalid submit | 22.2 | 17.1 |
| 500 | Ready | 223.1 | 205.0 |
| 500 | Input | 26.8 | 24.3 |
| 500 | Valid submit | 182.7 | 170.2 |
| 500 | Invalid submit | 145.8 | 121.6 |
| 1000 | Ready | 237.8 | 248.5 |
| 1000 | Input | 24.1 | 33.8 |
| 1000 | Valid submit | 489.0 | 522.3 |
| 1000 | Invalid submit | 508.6 | 555.3 |

### Collections (single observation per build and size)

| Rows × 4 | Operation | Baseline (ms) | Candidate (ms) |
| ---: | --- | ---: | ---: |
| 100 | Add | 263.8 | 461.1 |
| 100 | Remove first row | 478.3 | 373.6 |
| 100 | Submit | 50.7 | 66.0 |
| 500 | Add | 423.4 | 1308.3 |
| 500 | Remove first row | 1362.7 | 1549.3 |
| 500 | Submit | 267.6 | 289.3 |

**Interpretation:** the targeted engine paths are faster, while browser timings are mixed. A separate earlier run also showed variable browser timings. The 500-row add operation was notably slower in the paired observation; it requires further repeated profiling. A single collection observation is not sufficient to determine a stable regression or improvement. Do not claim universal speedups or publish solely on this evidence.

## Functional gates

- Typecheck, 36 unit/SSR tests, declaration consumer tests and Storybook typecheck passed.
- Coverage: 94.43% lines, 91.90% branches, 89.68% functions (all configured thresholds passed).
- All 10 Chromium integration scenarios passed; no uncaught browser errors.
- Storybook production build and code-copy documentation checks passed.
- Candidate tarball ESM/allowlist check passed; 95 files, no external demo bundled.
- Candidate tarball also passed the independent Mantine lab: 6 unit tests and 7 browser scenario groups (including mobile).
- React 18, Firefox, WebKit, release stress and CI performance budgets are still required before publication.

Reproduction instructions are in [the benchmark README](../README.md).
