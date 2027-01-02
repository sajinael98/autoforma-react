# Performance and quality

Measured browser baseline for **AutoForma React 2.0.0-rc.2**. These results describe one reproducible workload, not a universal ranking or a guarantee of production performance.

## What changed in 2.0.0-rc.3

The engine now has focused modules for schema rules, rendering, data paths, initial values and submission; the public API is unchanged. Exact and flat paths avoid unnecessary work. Static native scalar fields retain their React identity when array indices shift, while dynamic, nested and custom rendering retains path-specific lifecycle behavior.

Five alternating local comparisons of a native 500-row × 4-input form measured median first-row removal of **2,026 ms before** and **1,179 ms after** (42% lower). The median append was 550 ms before and 487 ms after; individual observations varied. These are isolated native-row measurements, not guarantees for custom UI renderers.

- [Engine refactor and paired browser measurements](https://github.com/sajinael98/autoforma-react/blob/master/benchmarks/results/readable-engine-review.md)
- [Repeated native array measurements and reproduction](https://github.com/sajinael98/autoforma-react/blob/master/benchmarks/results/native-row-reindex-rc.3.md)
- [Source architecture walkthrough](https://github.com/sajinael98/autoforma-react/blob/master/ARCHITECTURE.md)

## Large-form comparison (rc.2 historical baseline)

Median milliseconds (lower is better) for 1,000 rendered, required text fields. Heap is incremental live JavaScript heap after forced garbage collection; bundle is the complete production workload, including React and its renderer.

| Engine | Ready (ms) | Input (ms) | Valid submit (ms) | Heap (MiB) | Gzip (KiB) |
| --- | --- | --- | --- | --- | --- |
| AutoForma 2.0.0-rc.2 | 257.9 | 35.8 | 740.1 | 9.0 | 76.5 |
| React Hook Form 7.79.0 | 193.3 | 25.1 | 13.6 | 2.6 | 67.8 |
| RJSF 6.11.1 | 350.0 | 67.6 | 366.6 | 7.1 | 184.6 |
| Formily 2.3.7 | 1,166.6 | 35.7 | 188.9 | 29.4 | 95.2 |
| SurveyJS 3.6.0 | 3,699.3 | 49.9 | 154.4 | 41.9 | 651.5 |

AutoForma had the shortest median ready time among the four schema-driven adapters at this size, but the slowest valid submission in this workload. React Hook Form is a lower-level reference, not a schema-form competitor. SurveyJS uses its standard stylesheet; Formily uses a minimal native input renderer. Features and visual presentation are not equivalent.

## AutoForma nested arrays

One measured trial per size, four editable fields per row.

| Rows | Ready (ms) | Add (ms) | Remove first row (ms) | Submit (ms) |
| --- | --- | --- | --- | --- |
| 100 | 626.0 | 216.9 | 545.3 | 87.3 |
| 500 | 1,653.5 | 642.3 | 3,462.5 | 481.1 |

All output and invalid-input correctness checks passed. Large-array deletion was subsequently improved for built-in static scalar rows in rc.3; custom and nested renderers may still need workload-specific optimization.

## React profiling diagnostic

A separate profiling build at 500 fields recorded three fresh contexts per engine and three edits per context. Median React render duration and commit count per input event:

| Engine | Commits | Render duration (ms) |
| --- | --- | --- |
| AutoForma | 1 | 0.6 |
| React Hook Form | 0 | 0.0 |
| RJSF | 1 | 34.1 |
| Formily | 1 | 0.6 |
| SurveyJS | 1 | 1.5 |

React commits are not counts of individual component renders. Uncontrolled inputs can update without commits. This separate build adds profiling overhead; compare its diagnostics only, not its timings or bundle sizes with the ordinary production results.

## Stability and regression checks

- 20 flat-form benchmark cases completed with no correctness failures.
- 100 mount/unmount cycles of a 100-field form: 0.9 MiB post-GC retained heap delta.
- 1,000 array add/remove operations: 2.2 MiB post-GC retained heap delta.
- Historical rc.2 emitted-JavaScript test results: 35 passing tests, 93.62% line coverage, 91.79% branch coverage, 88.62% function coverage.
- Automated CI covers React 18 and 19 with Chromium, Firefox and WebKit, documentation interaction tests, public examples and packed-library validation. Production dependency audit is checked separately.

Heap results are not proof of leak-free behavior, and coverage is not a measure of whole-project browser coverage.

## Known limitations

The local 500-field input-to-frame p95 was 405.3 ms, above the 350 ms automated guardrail. A separate initial GitHub Actions smoke run passed; the baseline retains the slow sample and the limit remains unchanged. Large-form submission also needs optimization.

The recorded browser was headless Chromium 158.0.8127.0, Node 24.24.0, React 19.2.7 on Linux/AMD EPYC 9V74. Five fresh contexts per case, one warmup excluded, and three edits per sample. Input timing waits two animation frames; it is not INP. With five mount/submit samples, p95 equals the observed maximum. These measurements exclude backend calls, native memory and loading over a network.

## Reproduce

```bash
npm ci
npm ci --prefix benchmarks
npx playwright install --with-deps chromium
npm run build
npm run build --prefix benchmarks
npm run run --prefix benchmarks
node benchmarks/summarize.mjs benchmarks/results/latest.json
node benchmarks/verify-budget.mjs benchmarks/results/latest.json
```

- [Full results, all four form sizes](https://github.com/sajinael98/autoforma-react/blob/master/benchmarks/results/baseline-2.0.0-rc.2.md)
- [Raw benchmark observations](https://github.com/sajinael98/autoforma-react/blob/master/benchmarks/results/baseline-2.0.0-rc.2.json)
- [React profiling diagnostic report](https://github.com/sajinael98/autoforma-react/blob/master/benchmarks/results/profile-2.0.0-rc.2.md)
- [Methodology and engine adapters](https://github.com/sajinael98/autoforma-react/tree/master/benchmarks)
