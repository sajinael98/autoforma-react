# AutoForma React 2

A model-driven, UI-framework-independent React form engine built on React Hook Form. Designed and maintained for use as a standalone library, including large enterprise forms.

**Release candidate:** 2.0.0-rc.3. See [MIGRATION.md](MIGRATION.md) and [CHANGELOG.md](CHANGELOG.md) for decisions and verification limits.

## Installation

```bash
npm install autoforma-react@next react-hook-form
```

Peer requirements: React and React DOM 18–19, React Hook Form 7.79+ (7.x). Node 24 for development. No Mantine, Corevia, Refine or other design system is required.

## Quick start

Create a React + TypeScript application, install the package, copy the component below into `src/App.tsx`, and run your development server. No UI framework is required.

```tsx
import { useState } from "react";
import { createAutoForma } from "autoforma-react";

interface Product {
  name: string;
  price: number | null;
  active: boolean;
}

const ProductForm = createAutoForma<Product>();
const schema = ProductForm.defineSchema([
  { name: "name", type: "text", label: "Product name", required: true },
  { name: "price", type: "number", label: "Price", required: true, rules: { min: 0 } },
  { name: "active", type: "checkbox", label: "Active", initialValue: true },
]);

export default function ProductExample() {
  const [submitted, setSubmitted] = useState<Product | null>(null);
  return (
    <div className="autoforma-example">
      <ProductForm.Form schema={schema} onSubmit={setSubmitted} />
      {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
    </div>
  );
}
```

The schema declares the form structure and rules. AutoForma manages the state; your onSubmit callback receives the typed model. Replace the example state update with your own persistence service. For standalone usage, see [the complete usage guide](https://github.com/sajinael98/autoforma-react/blob/master/docs/USAGE.md).

## Model-driven API

```tsx
import { createAutoForma, type TypedFormRef } from "autoforma-react";
import { useRef } from "react";

interface Order {
  supplier: string;
  lines: { sku: string; quantity: number | null }[];
}

const OrderForm = createAutoForma<Order>();

const schema = OrderForm.defineSchema([
  { type: "group", name: "header", label: "Order header", fields: [
    { type: "text", name: "supplier", label: "Supplier", required: true },
  ] },
  { type: "array", name: "lines", label: "Lines", rules: { minLength: 1 }, fields: [
    { type: "text", name: "sku", label: "SKU", required: true },
    { type: "number", name: "quantity", label: "Quantity", initialValue: 1,
      required: true, rules: { min: 1, integer: true } },
  ] },
]);

export function PurchaseOrder() {
  const ref = useRef<TypedFormRef<Order>>(null);
  return (
    <OrderForm.Form
      ref={ref}
      schema={schema}
      onSubmit={async (values) => {
        // values is Order.
        // Replace this example with your persistence service.
        console.log(values);
      }}
    />
  );
}
```

Use `AutoForm<Order>` directly if a reusable model-bound factory is unnecessary. The typed schema checks names, nested scope, built-in field types, select options, default types, validator paths and field-change operations. The model is a compile-time contract; you must declare all fields your application needs and enforce required runtime constraints. The library does not infer a runtime TypeScript interface.

## Layout groups, fields and values

- Built-in data types: text, textarea, number, checkbox, email, password, url, tel, date, datetime, time, select, object and array (object rows).
- `group` is a transparent layout: its children use the same data scope, and the group does not appear in values. Plugin-defined layouts behave identically.
- `object` creates a nested object; `array` creates a collection with indexed children.
- V2 schema names are relative segments, unique within the data scope. Use nested object/array definitions instead of dotted field names. Runtime paths still use dots, including indices.
- Number fields emit numbers or null when cleared. Optional undeclared defaults may remain undefined. Use `rules.integer` for whole numbers and `step` for custom step size.
- Fields support label, description, placeholder, readonly, visible and custom metadata.
- Form-wide `readonly` is inherited by descendants. Built-in readonly values remain in submission. Custom renderers must enforce readonly themselves.
- Hidden values are retained. Validation remains explicit: use `rules.when` for conditional validation.
- Values are initial-only by default. `valuesMode="reset"` resets on meaningfully changed external defaults; equal data does not overwrite a draft.
- `valuesPolicy="preserve"` retains extra record properties. Default policy projects root and object values through schema definitions while keeping row metadata.
- Inputs and schemas should be immutable; define static configs outside render or memoize them.

## Validation and submit result

Declarative rules: `required`, `min`, `max`, `minLength`, `maxLength`, `integer`, `pattern`, localized `messages`, and conditional `when`. Required means presence; boolean false is a valid present value. A checkbox that must be checked needs a custom validator. Optional blank scalar fields skip length/range/pattern rules.

```tsx
const validate = OrderForm.defineValidators({
  "lines.quantity": ({ value, values, path }) =>
    value != null && value > 0 ? undefined : "Invalid quantity",
  "lines.0.sku": async ({ value }) =>
    value ? undefined : "First line is required",
});
```

Normalized rules apply to every existing row; exact indexed rules override normalized user rules. Declarative, plugin and user validators compose in that order, stopping at the first error per path.

Native React Hook Form rules run first. Declarative and custom rules run on submit, not on each keystroke. `onError` receives the flat actual error paths. A custom array/object renderer can subscribe to the isolated container error via `getContainerErrorPath(fieldSchema.name)`.

```tsx
const result = await ref.current?.submit();
if (result?.status === "submitted") {
  console.log(result.values);
} else if (result?.status === "invalid") {
  console.log(result.errors);
}
```

A reset through the typed ref/context during async validation cancels that obsolete submission before the save callback. The status is `cancelled`. Once an external save starts, cancellation cannot undo the external operation. Callback failures reject the submit promise and can be reported with `onSubmitError`. Concurrent submissions share one in-flight promise.

By default, AutoForm renders a native form. Use `asForm={false}` and `submitButton={false}` with external action bars. `useAutoFormContext<Order>()` exposes the typed runtime inside the form. Use `useFormState` for isolated dirty/error/submitting subscriptions.

## UI plugins

```tsx
import { definePlugin, Controller, getChildSchema, SchemaRenderer } from "autoforma-react";

const enterpriseUi = definePlugin({
  name: "enterprise-ui",
  uiConfig: {
    labels: { submit: "Save", add: "Add row", remove: "Remove row" },
    fieldWrapper: ({ fieldSchema, children }) => (
      <div data-field={fieldSchema.name}>{children}</div>
    ),
  },
  fieldTypes: [{
    type: "section",
    kind: "layout",
    renderer: ({ fieldSchema }) => (
      <section>
        <h2>{fieldSchema.label}</h2>
        <SchemaRenderer schema={getChildSchema(fieldSchema)} />
      </section>
    ),
  }],
});
```

Register plugins with `createAutoForma<Model, CustomSchema>({ plugins: [...] })` or the `plugins` form prop. Custom schema types extend `AnyFieldSchema`; for a typed custom layout, declare `layout: true`. Field-type registrations may also provide a pure `defaultValue`, `validateSchema` and synchronous/asynchronous `validateValue`.

Plugins are composed in registration order, later registrations win, then form-local configuration wins. Duplicate plugin names in one form are rejected. Renderer precedence: exact path, normalized path, then type. No global mutable registry or design-system dependency is used.

## Dynamic schema and calculated fields

```tsx
const changes = OrderForm.defineFieldChanges({
  "lines.quantity": ({ path, value, setValue }) => {
    // path is the actual indexed path. setValue is typed.
  },
});
```

The low-level `getValues`, `setValue`, `setValues`, and `setError` operations are available. Synchronous cycles and duplicate notifications are prevented. Runtime handlers for nested array fields can use a normalized path or an exact indexed path.

Dynamic schema updates use `dependsOn` and `updateFieldSchema`. The handler receives a declared dependency map and an AbortSignal; stale responses are ignored. Dependencies in nested arrays resolve within the common ancestor row. Runtime patches change presentation (label, options, visibility, readonly, metadata), not identity, layout, child schema, initial value, value type or compiled rules. Use conditional validators for conditional required/validation behavior.

## Documentation

Start Storybook locally with `npm run storybook`. The [live documentation](https://sajinael98.github.io/autoforma-react/) contains step-by-step guides, API references and one interactive, fully copyable example per feature.

- [Getting started](https://sajinael98.github.io/autoforma-react/?path=/docs/guide-getting-started--docs)
- [Complete usage guide](https://github.com/sajinael98/autoforma-react/blob/master/docs/USAGE.md)
- [All examples](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-overview--docs)
- [Basic product form](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-basic-product-form--docs)
- [Built-in fields](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-built-in-fields--docs)
- [Nested objects and arrays](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-nested-objects-and-arrays--docs)
- [Validation and async rules](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-validation-and-async-rules--docs)
- [Edit forms and external save](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-edit-forms-and-external-save--docs)
- [Dependent fields and dynamic schema](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-dependent-fields-and-dynamic-schema--docs)
- [Custom fields and layouts](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-custom-fields-and-layouts--docs)
- [Direct AutoForm and form context](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-direct-autoform-and-form-context--docs)
- [Custom renderers and UI configuration](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-custom-renderers-and-ui-configuration--docs)

- [Architecture and engine walkthrough](ARCHITECTURE.md)
- [Migration](MIGRATION.md)
- [Release process and npm trusted publishing](RELEASE.md)
- [Changelog](CHANGELOG.md)

## Development and testing

```bash
npm ci
npm run typecheck
npm test
npm run benchmark
npx playwright install chromium
npm run test:browser
npm run test:stories
npm run build-storybook
npm run test:storybook
npm pack --dry-run
npm pack
```

The library uses a portable TypeScript build, emits native ESM and declarations, and keeps React/RHF as peers. The compiler and plugin registry are memoized per immutable configuration, static fields do not watch dependency values, and dirty/submitting subscriptions are isolated from the form rendering root. Dynamic dependency projections use RHF's computed subscription to avoid duplicate requests.

The original microbenchmark measures synthetic engine operations, not browser interaction or render FPS. For real browser workloads and a reproducible comparison, see below.

## Performance and quality

- [Benchmark methodology and reproduction commands](benchmarks/README.md)
- [Measured v2.0.0-rc.2 baseline](benchmarks/results/baseline-2.0.0-rc.2.md) and [raw samples](benchmarks/results/baseline-2.0.0-rc.2.json)
- [Readable engine refactor measurements](benchmarks/results/readable-engine-review.md)
- [Repeated native row removal comparison](benchmarks/results/native-row-reindex-rc.3.md)
- [Separate React profiling diagnostic](benchmarks/results/profile-2.0.0-rc.2.md)
- [Performance documentation](https://sajinael98.github.io/autoforma-react/?path=/docs/performance-benchmarks--docs)

The benchmark measures 10–1,000 rendered inputs across five engines, validates submitted values and required-field rejection, and separately exercises AutoForma's nested arrays and lifecycle stress. The baseline exposes both strengths and slower large-form submission/row removal. It is not evidence of universal superiority. Automated checks exercise React 18/19, Chromium, Firefox and WebKit, and enforce production dependency audit, test coverage and coarse performance guardrails.

## License

Source-available under the original [LICENSE](LICENSE). Copyright and author attribution remain unchanged.
