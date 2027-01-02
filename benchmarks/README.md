# AutoForma browser benchmarks

A reproducible, isolated comparison of **a specific form workload**, not a claim that any engine is universally best.

## Published baseline

- [v2.0.0-rc.2 measured results](results/baseline-2.0.0-rc.2.md)
- [Raw browser observations and environment](results/baseline-2.0.0-rc.2.json)
- [Separate React profiling diagnostic](results/profile-2.0.0-rc.2.md) and [raw observations](results/profile-2.0.0-rc.2.json)

The full local comparison completed all 20 flat-form cases without correctness failures. The 500-field AutoForma input-to-frame p95 (405.3 ms) exceeded the 350 ms guardrail on that host; the separate initial GitHub Actions smoke run passed. The guardrail is unchanged. The baseline is retained, including its slow observations, rather than filtered or presented as a passing performance run.

## Reproduce

Use Node 24 and Playwright's supported Chromium build.

```sh
npm ci
npm ci --prefix benchmarks
npx playwright install --with-deps chromium
npm run build
npm run build --prefix benchmarks
npm run run --prefix benchmarks
node benchmarks/summarize.mjs benchmarks/results/latest.json
node benchmarks/verify-budget.mjs benchmarks/results/latest.json
```

All direct and transitive dependency versions are pinned by `benchmarks/package-lock.json`. These development-only comparison dependencies are not included in the published library. The root package lock is unchanged by installing the comparison.

For a quicker run:

```sh
BENCH_ENGINES=autoforma npm run build --prefix benchmarks
BENCH_ENGINES=autoforma BENCH_REPEAT=3 BENCH_STRESS=25 BENCH_ARRAY_STRESS_PAIRS=50 npm run run --prefix benchmarks
node benchmarks/verify-budget.mjs benchmarks/results/latest.json
```

On systems with an existing supported Chromium binary, set `CHROMIUM_PATH` explicitly. A different browser build or host cannot be treated as an identical experimental environment. Run the full suite while the machine is idle. Do not compare a laptop result directly with a shared CI runner.

## Compared engines

- AutoForma React v2, built from the checked-out library source.
- Direct React Hook Form (RHF), a lower-level reference, not a schema-form competitor.
- React JSON Schema Form (RJSF) with the AJV8 validator.
- Formily, using its schema field factory and a small native text input renderer.
- SurveyJS React, using its ordinary Survey renderer and stylesheet.

All workload builds use the same pinned React 19, React DOM, Vite, and browser automation. Each engine is bundled in its own production application; module resolution deduplicates React/React DOM/RHF. The engine adapters live in `adapters/` and can be reviewed. Engine versions and exact environment are included in the raw JSON result. Official API references used to write adapters: [RJSF quickstart](https://rjsf-team.github.io/react-jsonschema-form/docs/quickstart/), [Formily](https://github.com/alibaba/formily), [SurveyJS React](https://surveyjs.io/form-library/documentation/get-started-react), [Survey model](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model).

## Workload and metrics

- **Flat forms:** 10, 100, 500, 1,000 required text fields, each with the same initial string. All are rendered, not virtualized. The adapter creates its model/schema in the timed mount. No StrictMode or development-mode builds.
- **Correctness gate:** each sample checks the expected number of visible native text inputs, defaults, edits one input using browser keyboard events, submits and checks the entire output object, clears a required field, and verifies rejection. Errors fail the case rather than being dropped from the result.
- **Mount / ready:** elapsed browser time from constructing the shared descriptors and rendering the adapter to the expected number of visible inputs. Uses React root mounting through flushSync; asynchronous renderers wait until inputs exist. The secondary painted metric waits two animation frames; it is not first-contentful-paint or network load.
- **Input:** capture the actual input event, then wait two animation frames. This measures an input-to-paint-opportunity delay, not laboratory or real-user INP. Frame scheduling quantizes short durations.
- **Submit:** capture the real external Save button click, then measure until the adapter reports the validated result. Includes each library's submission/validation path, not backend network time. SurveyJS calls model.validate() and returns model.data, without completing/hiding the survey. RJSF disables native browser constraints to exercise its AJV validator. All have required semantics; the adapters do not implement equivalent advanced validation, styling, or full feature sets. The invalid timing is measured separately.
- **Memory:** Chromium CDP collects garbage before mounting and after the form has reached a ready state. Report the difference in live JS heap and the total ready heap. This excludes DOM/native/GPU memory, process RSS and network caches. A post-GC increase is an investigation signal, not proof of a leak.
- **Bundle:** sum Gzip level-9 sizes of all emitted JS/CSS in each isolated Vite production build, including React, shared harness and engine adapter. This is workload bundle size, not the standalone npm tarball size or a universal import cost. SurveyJS includes its standard CSS; other workloads use their native/minimal markup.
- **AutoForma arrays:** 100 and 500 rows × 4 required text fields, with add/remove and validated submit; separately 100 mount/unmount cycles and 1,000 synthetic DOM add/remove operations. Array trials measure one sample per configured size and include Playwright click/DOM synchronization overhead. We do not report cross-engine array rankings because those engines' array layouts differ.
- **Samples:** one warmup excluded per engine and size, five recorded fresh contexts per default case, three input events per sample. The engine order rotates by round to reduce order bias. Report median and nearest-rank p95, as well as raw samples. With five mount/submit observations the p95 is the largest observed value; it is not a reliable population-tail estimate.
- **Profiling:** optional, separate React production profiling build (see below). Count React commits and profiler actualDuration during an edit, not individual component render calls. Profiling adds overhead; do not compare its timings or sizes to the ordinary production run.

```sh
BENCH_PROFILE=1 npm run build --prefix benchmarks
BENCH_PROFILE=1 BENCH_SIZES=500 BENCH_REPEAT=3 BENCH_ARRAY_ROWS= BENCH_STRESS=0 BENCH_ARRAY_STRESS_PAIRS=0 npm run run --prefix benchmarks
node benchmarks/summarize.mjs benchmarks/results/latest-profile.json
```

Environment overrides: BENCH_ENGINES, BENCH_SIZES, BENCH_REPEAT, BENCH_TYPING, BENCH_WARMUPS, BENCH_ARRAY_ROWS (empty disables arrays), BENCH_STRESS, BENCH_ARRAY_STRESS_PAIRS, BENCH_TIMEOUT, BENCH_PROFILE, BENCH_OUT. Use the default suite for the baseline. The raw JSON includes every observation and failed cases.

## CI and release policy

[AutoForma performance workflow](../.github/workflows/performance.yml) runs the AutoForma correctness smoke and broad resource/latency guardrails on engine, benchmark or package changes; a manual full comparison uploads the results and a summary. The publish workflow also requires the smoke suite before an npm publication is possible. Guardrails are deliberately broad so noisy shared CI machines do not block releases for trivial timing variations; they reject severe regressions and incorrect outputs, not a competitor ranking. Review full trends on comparable hardware before tightening the thresholds.

The main CI covers React 18 and 19 on Chromium, Playwright Firefox and WebKit (WebKit is not a certification of Safari), production npm audit, Node test coverage, and the existing integration/documentation suites. Coverage of Node-executed emitted JS is not whole-project/browser coverage. The comparative packages are not part of AutoForma's runtime or its production audit scope.

## Interpretation

All engines serve different use cases. React Hook Form is a lower-level state-management baseline; RJSF uses JSON Schema/AJV; Formily uses its reactive schema renderer; SurveyJS includes survey presentation and behavior. Results only establish measured behavior of these adapters, exact versions, browser and environment. No single score establishes overall quality, accessibility, feature parity, stability or suitability for every project. Results can change with different forms, renderers, hardware and versions. Prefer a second independent same-hardware run when making performance claims.

## Compare two AutoForma revisions

Use the same machine and browser, with no unrelated builds running. Build the baseline in a separate worktree (or copy its existing `dist` folder), then build the revision being evaluated. The built distributions must target the same React/RHF peer versions for a fair comparison.

```bash
git worktree add --detach ../autoforma-before <baseline-commit>
(cd ../autoforma-before && npm ci && npm run build)
npm run build
npm ci --prefix benchmarks

# Engine-only comparison: 25 alternating samples of five operations each.
node scripts/compare-engine.mjs ../autoforma-before/dist dist

# Browser comparison: both bundles use the same benchmark page and adapter.
BENCH_BASELINE_DIST="$(realpath ../autoforma-before/dist)" \
BENCH_ENGINES=autoforma-before,autoforma npm run build --prefix benchmarks

BENCH_ENGINES=autoforma-before,autoforma BENCH_BASELINE_SHA=<baseline-commit> \
BENCH_REPEAT=5 BENCH_STRESS=0 BENCH_ARRAY_STRESS_PAIRS=0 \
BENCH_OUT=benchmarks/results/latest-paired.json npm run run --prefix benchmarks
```

Set `CHROMIUM_PATH` if a custom Chromium executable is needed. Replace the baseline commit placeholder before running. In PowerShell, set each environment variable using `$env:NAME = "value"` before invoking the command.

Flat workloads alternate the two builds within each measurement round. Collection samples are measured for both builds; single collection observations are not a statistically robust latency estimate. Run the standard stress and CI budget checks separately on the candidate. Neither isolated engine timings nor a single browser run prove superiority across all real applications.
