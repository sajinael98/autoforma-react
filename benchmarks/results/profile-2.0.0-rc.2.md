# AutoForma browser benchmark — React profiling build

Diagnostic profile only: timings and bundles include profiling overhead and must not be compared with ordinary production results.

Chromium 158.0.8127.0; React 19.2.7; Node v24.24.0; linux 6.18.64

All times in milliseconds, post-GC incremental JS heap in MiB. Input delay is input event to a double requestAnimationFrame paint opportunity, not INP. Median / p95, nearest-rank p95.

| Engine | Fields | Ready median / p95 | Input median / p95 | Submit median / p95 | Invalid median / p95 | Heap median |
|---|---:|---:|---:|---:|---:|---:|
| autoforma 2.0.0-rc.2 | 500 | 290.9 / 377.3 | 27.4 / 117.1 | 155.0 / 269.2 | 195.5 / 215.5 | 5.2 |
| rhf 7.79.0 | 500 | 164.7 / 170.7 | 21.4 / 56.9 | 8.7 / 9.7 | 4.1 / 6.8 | 1.9 |
| rjsf 6.11.1 | 500 | 241.6 / 341.1 | 62.1 / 98.7 | 220.9 / 448.2 | 18.2 / 23.9 | 4.5 |
| formily 2.3.7 | 500 | 481.4 / 784.7 | 20.1 / 82.6 | 112.7 / 172.5 | 85.6 / 86.4 | 15.5 |
| survey 3.6.0 | 500 | 1963.0 / 2441.8 | 42.6 / 99.1 | 71.6 / 140.5 | 21.4 / 24.9 | 22.7 |

## Profiling workload bundle including React (Gzip KiB)

| Engine | JS | CSS | Total |
|---|---:|---:|---:|
| autoforma | 81.5 | 0.0 | 81.5 |
| rhf | 72.8 | 0.0 | 72.8 |
| rjsf | 189.7 | 0.0 | 189.7 |
| formily | 100.1 | 0.0 | 100.1 |
| survey | 599.6 | 56.4 | 655.9 |

## Profiling build: React commits per input event

| Engine | Fields | Commit count median / p95 | Render duration median / p95 (ms) |
|---|---:|---:|---:|
| autoforma | 500 | 1.0 / 1.0 | 0.6 / 1.8 |
| rhf | 500 | 0.0 / 0.0 | 0.0 / 0.0 |
| rjsf | 500 | 1.0 / 1.0 | 34.1 / 55.8 |
| formily | 500 | 1.0 / 1.0 | 0.6 / 6.4 |
| survey | 500 | 1.0 / 1.0 | 1.5 / 8.8 |

Complete cases: 5; failures: 0.
