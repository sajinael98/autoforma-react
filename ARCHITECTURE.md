# AutoForma 2 architecture

## Read the engine in this order

Start with one ordinary text input. The same flow supports nested collections and custom renderers.

```tsx
const schema = [{ type: "text", name: "customer", label: "Customer", required: true }] as const;
```

1. **AutoForm** (`core/AutoForm.tsx`) composes plugins, compiles the schema, and combines validation rules. The result is handed to the form runtime.
2. **compileSchema** (`core/schema.ts`) walks the schema only when its configuration changes. It checks field names and types, resolves plugin defaults, and records data paths. `core/fieldRules.ts` owns declarative validation and rule precedence.
3. **FormGenerator** (`components/FormGenerator/FormGenerator.tsx`) creates a single React Hook Form instance, initializes values, handles reset, and exposes the runtime through a ref and context.
4. **SchemaRenderer** walks the visible schema. `FieldRenderer.tsx` chooses an ordinary field or a dependent field; only the dependent version watches other values.
5. **ResolvedField** chooses a custom renderer by exact name, normalized name, or type, then applies the optional field wrapper. If no custom renderer exists, `NativeField.tsx` renders layouts, objects, arrays, or scalar fields. `NativeInput.tsx` maps scalar values to HTML inputs.

A change updates RHF directly. `utils/fieldChanges.ts` observes user changes, avoids duplicate callbacks and guards synchronous circular updates. `DynamicField.tsx` combines the current dependency snapshot with the latest safe presentation patch.

On submit, `utils/submission.ts` runs the RHF submit lifecycle, calls `utils/validation.ts` (which expands normalized array rules into concrete row paths), applies errors and calls the consumer's persistence callback. Concurrent submissions share one promise; reset invalidates an obsolete validation generation.

## Where to make a change

| Responsibility | File under `src/lib/` |
| --- | --- |
| Public exports, model and path types | `index.ts`, `types/form.types.ts`, `core/typed.ts` |
| Plugin registration and renderer priority | `core/plugins.ts`, `components/FieldRenderer/ResolvedField.tsx` |
| Schema shape and duplicate paths | `core/schema.ts` |
| Required, number, regex and other rule checks | `core/fieldRules.ts` |
| Indexed paths and child scopes | `utils/fieldPaths.ts` |
| Default projection and data preservation | `utils/initialValues.ts` |
| Cloning and value comparisons | `utils/valueUtils.ts` |
| Native input behavior and accessibility | `components/FieldRenderer/NativeInput.tsx` |
| Array rows, append/remove, layouts and object rendering | `components/FieldRenderer/NativeField.tsx` |
| Dependent field presentation and async cancellation | `components/FieldRenderer/DynamicField.tsx`, `utils/dynamicSchema.ts` |
| Change events and calculated fields | `utils/fieldChanges.ts` |
| Submit, reset, error handling | `utils/submission.ts`, `components/FormGenerator/FormGenerator.tsx` |

The helper barrel `formHelpers.ts` preserves existing imports; it contains no engine logic. The source does not require a custom state container, event bus, class hierarchy or design-system dependency.

`src/stories` contains the public documentation and runnable examples. `tests` covers the compiler, engine, SSR, RHF lifecycle, public declarations and browser behavior.

The core never imports a design system or backend framework. Consumer-owned plugins provide design-system bindings, resource selectors, tables, tabs and other domain-specific UI. Runtime rules are not a substitute for server authorization or data validation.

## Performance design

The schema compiler and plugin registry are memoized by immutable configuration identity. Static fields do not create dependency watchers. Dynamic fields subscribe to computed dependency maps; stale async results are discarded. Container error and dirty/submitting subscriptions are isolated. RHF row IDs provide stable React keys when collections change. Memoized rows avoid extra rendering when unchanged props are reused. Static native scalar fields retain their React identity when a row is reindexed; actual RHF paths still change. Nested containers, dynamic fields, custom renderers and wrappers stay keyed by path so path-bound lifecycle state is never silently reused. Exact path lookups and flat path access skip unnecessary normalization or segment allocation.

Do not recreate large schema/configuration objects or handler maps at every render; keep them immutable. Benchmark real workload, not only synthetic engine operations. Built-in arrays render every row; virtualization is a consumer renderer responsibility.

## Data and lifecycle

Layouts are transparent, objects create nested records, arrays contain object rows. Model-bound paths use actual indexed runtime paths and normalized rule paths. Default projection, unknown-property preservation, resets and readonly are explicit. Hidden fields retain their data.

Submission validates once per in-flight operation and returns submitted, invalid or cancelled. An obsolete validation is cancelled on typed reset before external persistence; external side effects cannot be cancelled automatically. Use typed ref/reset for this lifecycle guarantee. Asynchronous schema patches affect presentation only. Field-change handlers are synchronous.

## Maintenance

Treat public types, exports, documented behavior and defaults as API. Add regressions for bug fixes. New features require working documentation examples and release notes. Keep private local demos outside version control and package artifacts. Publish only checked tarballs.
