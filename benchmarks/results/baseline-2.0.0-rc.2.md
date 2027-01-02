# AutoForma browser benchmark

Chromium 158.0.8127.0; React 19.2.7; Node v24.24.0; linux 6.18.64

All times in milliseconds, post-GC incremental JS heap in MiB. Input delay is input event to a double requestAnimationFrame paint opportunity, not INP. Median / p95, nearest-rank p95.

| Engine | Fields | Ready median / p95 | Input median / p95 | Submit median / p95 | Invalid median / p95 | Heap median |
|---|---:|---:|---:|---:|---:|---:|
| autoforma 2.0.0-rc.2 | 10 | 26.2 / 66.2 | 19.6 / 29.1 | 12.1 / 18.9 | 4.5 / 6.1 | 0.7 |
| rhf 7.79.0 | 10 | 21.4 / 25.4 | 15.1 / 112.0 | 2.1 / 6.0 | 1.3 / 3.3 | 0.5 |
| rjsf 6.11.1 | 10 | 33.1 / 67.6 | 17.5 / 111.1 | 77.6 / 217.6 | 6.8 / 15.2 | 0.6 |
| formily 2.3.7 | 10 | 45.8 / 180.9 | 17.1 / 25.8 | 4.3 / 15.4 | 7.5 / 8.2 | 1.0 |
| survey 3.6.0 | 10 | 299.8 / 395.8 | 20.3 / 86.4 | 6.1 / 20.8 | 2.9 / 5.3 | 2.3 |
| autoforma 2.0.0-rc.2 | 100 | 94.1 / 109.3 | 20.3 / 51.1 | 27.6 / 36.6 | 15.0 / 19.3 | 1.5 |
| rhf 7.79.0 | 100 | 40.4 / 106.9 | 19.2 / 57.0 | 3.2 / 5.6 | 0.8 / 3.3 | 0.7 |
| rjsf 6.11.1 | 100 | 59.9 / 134.1 | 23.6 / 75.1 | 110.4 / 214.8 | 10.1 / 21.4 | 1.2 |
| formily 2.3.7 | 100 | 146.0 / 338.7 | 22.4 / 205.4 | 24.8 / 62.6 | 21.5 / 27.8 | 3.7 |
| survey 3.6.0 | 100 | 551.5 / 955.1 | 22.6 / 36.2 | 29.2 / 44.7 | 14.4 / 24.1 | 6.1 |
| autoforma 2.0.0-rc.2 | 500 | 284.7 / 900.8 | 30.2 / 405.3 | 202.5 / 342.9 | 150.4 / 274.7 | 4.9 |
| rhf 7.79.0 | 500 | 170.5 / 249.9 | 28.2 / 88.9 | 9.1 / 17.2 | 13.0 / 14.9 | 1.6 |
| rjsf 6.11.1 | 500 | 194.9 / 796.4 | 60.8 / 147.8 | 395.4 / 832.5 | 16.1 / 42.3 | 3.9 |
| formily 2.3.7 | 500 | 709.0 / 1582.3 | 32.7 / 127.2 | 235.3 / 321.8 | 92.9 / 197.5 | 15.2 |
| survey 3.6.0 | 500 | 3035.9 / 3882.6 | 47.4 / 107.9 | 136.6 / 164.2 | 43.3 / 66.2 | 21.9 |
| autoforma 2.0.0-rc.2 | 1000 | 257.9 / 339.1 | 35.8 / 95.3 | 740.1 / 846.6 | 619.2 / 859.6 | 9.0 |
| rhf 7.79.0 | 1000 | 193.3 / 245.6 | 25.1 / 55.6 | 13.6 / 19.8 | 4.7 / 8.5 | 2.6 |
| rjsf 6.11.1 | 1000 | 350.0 / 458.9 | 67.6 / 177.8 | 366.6 / 432.7 | 18.0 / 31.3 | 7.1 |
| formily 2.3.7 | 1000 | 1166.6 / 1531.2 | 35.7 / 59.2 | 188.9 / 379.9 | 128.9 / 192.7 | 29.4 |
| survey 3.6.0 | 1000 | 3699.3 / 5149.1 | 49.9 / 496.6 | 154.4 / 191.4 | 48.3 / 76.9 | 41.9 |

## Production workload bundle including React (Gzip KiB)

| Engine | JS | CSS | Total |
|---|---:|---:|---:|
| autoforma | 76.5 | 0.0 | 76.5 |
| rhf | 67.8 | 0.0 | 67.8 |
| rjsf | 184.6 | 0.0 | 184.6 |
| formily | 95.2 | 0.0 | 95.2 |
| survey | 595.2 | 56.4 | 651.5 |

## AutoForma array workload

| Rows × 4 fields | Ready (ms) | Add (ms) | Remove (ms) | Submit (ms) | Heap (MiB) |
|---|---:|---:|---:|---:|---:|
| 100 | 626.0 | 216.9 | 545.3 | 87.3 | 4.0 |
| 500 | 1653.5 | 642.3 | 3462.5 | 481.1 | 17.0 |

Mount/unmount stress: 100 cycles, 100 fields, post-GC retention delta 0.9 MiB.

Array stress: 1000 add/remove operations, post-GC retention delta 2.2 MiB.

Complete cases: 20; failures: 0.

## Baseline interpretation

Source: `e97005497c82fd854afccf3aaa10d9c5a9c179d6`. AMD EPYC 9V74, 9 available logical CPUs, headless Chromium 158.0.8127.0 (locally provided binary), React 19.2.7, Node 24.24.0. Five recorded fresh contexts per case, one excluded warmup and three edits per sample. The browser correctness checks passed in all 20 cases. The local 500-field input p95 (405.3 ms) exceeded the 350 ms limit; the first separate GitHub Actions smoke run passed. Do not treat the local report as a passing performance gate. See [methodology](../README.md) for details and limitations. The large-array deletion and validated submission times are improvement targets.
