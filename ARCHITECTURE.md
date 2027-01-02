# AutoForma 2 architecture

## Boundaries

- `src/lib/core/typed.ts`: compile-time model/schema/path contracts.
- `src/lib/core/AutoForm.tsx`: typed factory, plugin composition and schema compilation.
- `src/lib/core/schema.ts`: validates schema, produces normalized containers and declarative validators.
- `src/lib/core/plugins.ts`: per-form extension registry, deterministic UI configuration composition.
- `src/lib/components/FormGenerator`: one RHF runtime, defaults/reset, typed runtime and submit lifecycle.
- `src/lib/components/SchemaRenderer` and `FieldRenderer`: recursive rendering, scoped controls and dynamic presentation.
- `src/lib/utils`: immutable default values, path resolution, field changes, validation, cancellation.
- `src/stories`: public documentation and independently authored runnable examples; not part of the npm runtime.
- `tests`: compiler, engine, SSR, RHF lifecycle, public declaration and browser regression coverage.

The core never imports a design system or backend framework. Consumer-owned plugins provide design-system bindings, resource selectors, tables, tabs and other domain-specific UI. Runtime rules are not a substitute for server authorization or data validation.

## Performance design

The schema compiler and plugin registry are memoized by immutable configuration identity. Static fields do not create dependency watchers. Dynamic fields subscribe to computed dependency maps; stale async results are discarded. Container error and dirty/submitting subscriptions are isolated. RHF row IDs provide stable React keys when collections change.

Do not recreate large schema/configuration objects or handler maps at every render; keep them immutable. Benchmark real workload, not only synthetic engine operations. Built-in arrays render every row; virtualization is a consumer renderer responsibility.

## Data and lifecycle

Layouts are transparent, objects create nested records, arrays contain object rows. Model-bound paths use actual indexed runtime paths and normalized rule paths. Default projection, unknown-property preservation, resets and readonly are explicit. Hidden fields retain their data.

Submission validates once per in-flight operation and returns submitted, invalid or cancelled. An obsolete validation is cancelled on typed reset before external persistence; external side effects cannot be cancelled automatically. Use typed ref/reset for this lifecycle guarantee. Asynchronous schema patches affect presentation only. Field-change handlers are synchronous.

## Maintenance

Treat public types, exports, documented behavior and defaults as API. Add regressions for bug fixes. New features require working Storybook examples and release notes. Keep private local demos outside version control and package artifacts. Publish only checked tarballs.
