# Changelog

## Documentation website (unreleased documentation update)

- Replaced Storybook with a responsive React + Mantine documentation website with a standalone AutoForma brand, searchable guides, API reference, live examples, code copy, theme switching, legacy-link migration and performance documentation.
- Kept the published library API and npm version unchanged. Mantine and website dependencies are isolated in the private website project.
- Replaced Storybook interaction gates with production-site Playwright checks.
- Updated root and website Vite and refreshed vulnerable root development tooling within existing version ranges. Added full root and website dependency audits to CI and release gates; Pages also audits its website dependencies.


## 2.0.0-rc.3 — release candidate

- Separated schema structure, declarative rules, native rendering, dynamic presentation, defaults, paths, change events and submission into focused readable modules without changing the public API.
- Skipped unnecessary normalization and segment allocation for exact or flat paths. Added paired engine and browser comparison tools and regression tests.
- Preserved native scalar field identity when a surviving array row is reindexed. Custom renderers, wrappers, dynamic fields and nested containers retain their path-bound lifecycle. Added browser assertions for DOM identity, shifted values/errors and change callbacks.
- In five alternating native 500-row × 4-input comparisons, median first-row removal fell from 2,026 ms to 1,179 ms (42% lower). Other browser measurements vary; this is not a universal performance claim. See the [raw results and methodology](benchmarks/results/native-row-reindex-rc.3.md).
- Updated the architecture walkthrough, version-matched usage documentation and Storybook performance guidance. No private demo is included in the package or repository.

## 2.0.0-rc.2 — release candidate

- Fixed a TypeScript contract that previously narrowed custom field types inside custom layouts; added a declaration regression fixture.
- Replaced outdated v2 Storybook documentation with nine version-matched MDX pages, six interactive examples and interaction scenarios. Retained old stories in a clearly labeled legacy section.
- Added manual, gated npm trusted publishing and separate GitHub Pages workflows; default prerelease tag is next.
- Added architecture, release, contribution and security guidance; excluded private local demos from CI and publishing, and repurposed the Dockerfile for Storybook.
- Local verification: 30 Node/SSR/RHF tests passed, source and consumer declarations passed, all Storybook TypeScript stories and configuration passed, all nine MDX pages compiled with the Storybook MDX loader, and the 65-file npm tarball passed its file allowlist and a rendering smoke test in an independent temporary consumer using the local peer dependencies.
- Full Storybook build, browser interaction tests and a clean registry install are still release gates: the supplied dependency archive lacks native Linux Vite/oxc binaries and the environment lacks Chromium. No npm publish is implied.

## 2.0.0-rc.1 — review candidate

### New architecture
- Model-driven `AutoForm<Model>` and `createAutoForma<Model, CustomSchema>()` with typed field names, recursive schemas, rule paths, renderer controls, field changes, ref and submission values.
- Runtime schema compiler detects duplicate paths, missing containers, unsafe names, unknown field types, invalid rules, bad options and cyclic schemas.
- Per-form plugin registry supports renderer priority, UI wrappers, labels, transparent layouts, custom field schema validation, defaults and value validators.
- Transparent groups, form-wide readonly, native textarea/email/password/url/tel, numeric values, integer and range rules, explicit unknown-value preservation.
- Result-bearing, deduplicated submission and cancellation of obsolete async validation after reset; container errors are isolated from their child field errors.
- Static field rendering uses a stable control/config context. Dirty and submitting subscriptions are isolated. Dynamic dependency projections use RHF computed subscriptions. Synchronous validators avoid unnecessary promise chains.
- Preserved the existing low-level FormGenerator as a compatibility adapter, not a separate engine.

### Verification
- 30 passing Node regression, React server-rendering, actual RHF lifecycle and schema/registry tests.
- TypeScript build and consumer checks (including deliberate invalid model/path assignments) passed.
- Synthetic benchmark (Node 24.24.0, median of 15 runs after warm-up): 1,000 schema declarations compiled in 1.33 ms; 1,000 rows / 8,000 numeric values initialized in 6.95 ms; 8,000 values validated in 33.15 ms. These are environment-specific engine-only timings, not browser FPS or guarantees.
- Browser integration scenarios are provided but could not be executed in this environment: the Chromium installation is missing and the source archive supplied Windows-specific Vite dependencies.
- No clean dependency installation, React 18 matrix, Storybook build, full lint run or production benchmark was completed. No package publishing or Git remote operation was performed.

Read MIGRATION.md before switching applications to v2.


## 1.75.0 — review candidate (2027-01-01)

### Fixed
- Correct dependency and callback paths in nested arrays, including terminal indices and indexed overrides.
- Use current schema props instead of freezing the first rendered schema.
- Cancel obsolete asynchronous schema requests; ignore outdated results and report current failures.
- Apply readonly consistently to default inputs, selects, checkboxes, array controls, and descendants.
- Merge object defaults and array-row defaults without mutating caller data.
- Validate missing fields, collections, nested properties and asynchronous validators; forward native RHF validation errors.
- Await asynchronous submission and deduplicate concurrent submit calls.
- Render custom submit buttons and support an optional native form boundary.
- Associate native labels and errors with inputs; avoid uncontrolled-to-controlled input transitions.
- Avoid repeated field-change notifications and prevent synchronous cyclic updates.
- Fix declaration entrypoint and align root lockfile version with the package version.

### Added
- `valuesMode="reset"` for explicit edit-record synchronization.
- `asForm` for native submit/keyboard semantics.
- `valueAsNumber: true` for numeric input output (`number | null`).
- `onSchemaError`, `onFieldChangeError`, `onSubmitError`.
- `signal` for dynamic updates, `path` for validators, optional RHF set-value flags and `setValues` for field-change handlers.
- Recursive custom field types and exact indexed renderer/handler precedence.
- TypeScript consumer fixture, Node regression tests, React SSR checks, RHF lifecycle tests, Playwright integration scenarios and portable TypeScript build.

### Compatibility
The package name, root exports, generic renderer configuration, imperative submit and existing peer dependency ranges are retained. Initial-only values, the absence of a native form wrapper, and legacy numeric input strings remain the defaults.

Corrected behavior may still affect applications relying on the old bugs: parent and collection validators now run; explicit null defaults are preserved; readonly is actually enforced in native controls; field-change handlers run once per meaningful change. Array rows receive missing schema defaults. The native select placeholder is now English ("Choose..."). A custom renderer remains responsible for enforcing readonly on its own interactive controls.

### Verification
- 19 Node regression, real RHF lifecycle, React server-rendering and dynamic update tests passed.
- TypeScript source check and consumer declaration check passed.
- Local package build and package-entry import passed.
- Browser integration scenarios were authored but not executed successfully because the supplied browser installation could not launch and the archived Vite native dependencies were Windows-specific. Run the documented browser test command in a clean installation.
- No npm publishing, remote push, React 18 compatibility matrix, Storybook build, production performance benchmark, or full lint pass was performed.
