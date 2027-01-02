# AutoForma React v2 — Usage guide

This guide targets the published 2.0.0-rc.2 release candidate. The [interactive documentation](https://sajinael98.github.io/autoforma-react/) runs the same examples. No knowledge of Corevia, Mantine or Refine is required.

## Installation and mental model

```bash
npm create vite@latest my-app -- --template react-ts
cd my-app
npm install
npm install autoforma-react@next react-hook-form
npm run dev
```

For an existing React project, install only the library and React Hook Form. React/React DOM 18–19 and RHF 7.79+ (7.x) are peers. To pin this release candidate, install `autoforma-react@2.0.0-rc.2`. The library is an ESM package with TypeScript declarations.

1. Define a TypeScript model for the form data.
2. Define the runtime schema (input types, names, labels, defaults, and rules). A TS interface is not a runtime schema.
3. Choose `createAutoForma<T>()` to bind model, validators, changes and plugins, or use `AutoForm<T>` directly.
4. Render the form; the library manages a single React Hook Form runtime, validation and submission.
5. Use your own API, persistence, authorization, design system and business workflows.

Each example below is a complete TSX component. Copy it into `src/App.tsx` in a new Vite project to run it. The `autoforma-example` class is optional and styles the Storybook preview only. No library stylesheet is required.

## Form data and schema rules

| Schema type | Output in the model |
| --- | --- |
| text, textarea, email, password, url, tel | string |
| date, datetime, time | native input strings |
| select | string option value |
| number | number or null when cleared |
| checkbox | boolean |
| object | nested object |
| array | array of object rows |
| group | transparent layout; no own data property |
| custom field | application-defined value |

Use relative names in the schema: children of an object/array declare their own keys. Runtime callbacks use actual paths such as `lines.0.qty`; normalized validators and field-change handlers can use `lines.qty` for every row. A group does not add a nesting level.

Common properties: name, type, label, initialValue, placeholder, description, required, rules, readonly, visible, dependsOn and meta. Selects use options; object, array and group fields use fields. Number inputs support step. Readonly values remain in submissions; hidden values are retained and can still validate. Required checks presence (false is present); use an explicit custom validator for acceptance.

## Form API at a glance

| Property | Usage |
| --- | --- |
| schema | Required typed schema |
| onSubmit | Required sync/async callback receiving typed model |
| values | Load record/default values |
| valuesMode | initial (default) or reset when external data changes |
| valuesPolicy | schema (default) or preserve extra properties |
| validate | Path-indexed sync or async validators |
| onError | Flat actual-path validation errors during submit |
| onSubmitError | Unexpected validation or persistence failure |
| onFieldChange | Typed path-indexed synchronous business calculations |
| updateFieldSchema | Dynamic presentation changes keyed by field path |
| onSchemaError / onFieldChangeError | Callback failure handlers |
| onDirty | Observe unsaved changes |
| readonly | Inherited read-only mode |
| ref | TypedFormRef exposes submit, reset, getValues, setValue, setError, trigger, control and more |
| uiConfig | Form-local renderers, wrappers and labels |
| plugins | Shared or per-form extension registrations |
| asForm | Native form boundary (true by default) |
| submitButton | true, false or an explicit React node |
| children | React descendants inside shared runtime providers |

Define static factories, schemas, validators and plugin arrays outside React render where possible. Prefer isolated useWatch/useFormState subscriptions instead of watching the entire form.

## API persistence and errors

In the basic example replace onSubmit with your own async save handler. This is an illustrative endpoint supplied by your application:

```tsx
onSubmit={async (product) => {
  const response = await fetch("/api/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(product),
  });
  if (!response.ok) throw new Error("Save failed");
}}
onError={(errors) => console.log(errors)}
onSubmitError={(error) => console.error(error)}
```

Use the typed ref or context to apply field-level errors from your backend with setError; for example `ref.current?.setError("name", { type: "server", message: "Name already exists" })` for the product model. Handle failed HTTP requests in your application. Do not rely on client-side validation for authorization or database integrity.

External submit returns a promise with `submitted` (values), `invalid` (flat errors), or `cancelled` (obsolete submission). Unexpected failures reject; catch them in external action handlers. Concurrent submits reuse one in-flight promise. Reset cancels obsolete async validation before persistence starts, but cannot reverse a request already sent.

# Complete examples

## Basic product form

Start with a typed model, define your schema once, and render a complete form. The form manages values, validation and submission without requiring a UI framework.

[Interactive demo](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-basic-product-form--docs) · [Example source](../src/stories/V2/examples/ProductForm.tsx)

Enter a product name and price, then submit. Clear the price or enter a negative number to see validation.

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

## Built-in fields

Explore every native scalar input, validation rules, and transparent layout groups. Group names do not appear in submitted data.

[Interactive demo](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-built-in-fields--docs) · [Example source](../src/stories/V2/examples/BuiltInFields.tsx)

Enter a full name and valid email, then submit. Try an invalid email or age below 18 first.

```tsx
import { useState } from "react";
import { createAutoForma } from "autoforma-react";

type Contact = { name: string; email: string; password: string; website: string; phone: string; birthday: string; appointment: string; time: string; notes: string; age: number | null; active: boolean; role: "admin" | "staff" };
const contact = createAutoForma<Contact>();
const contactSchema = contact.defineSchema([
  { type: "group", name: "identity", label: "Identity", fields: [
    { type: "text", name: "name", label: "Full name", required: true },
    { type: "email", name: "email", label: "Email", required: true, rules: { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ } },
    { type: "password", name: "password", label: "Password", rules: { minLength: 8 } },
    { type: "url", name: "website", label: "Website" },
    { type: "tel", name: "phone", label: "Phone" },
    { type: "number", name: "age", label: "Age", rules: { integer: true, min: 18 } },
    { type: "checkbox", name: "active", label: "Active", initialValue: false },
    { type: "select", name: "role", label: "Role", initialValue: "staff", options: [{ label: "Staff", value: "staff" }, { label: "Admin", value: "admin" }] },
  ] },
  { type: "group", name: "schedule", label: "Schedule", fields: [
    { type: "date", name: "birthday", label: "Birthday" },
    { type: "datetime", name: "appointment", label: "Appointment" },
    { type: "time", name: "time", label: "Time" },
    { type: "textarea", name: "notes", label: "Notes" },
  ] },
]);

export default function ContactExample() {
  const [saved, setSaved] = useState(false);
  return <div className="autoforma-example">
    <contact.Form schema={contactSchema} onSubmit={() => setSaved(true)} />
    {saved && <p role="status">Contact saved</p>}
  </div>;
}
```

## Nested objects and arrays

Build a purchase order with a nested supplier object and an editable array of line items. Calculated totals use typed field-change handlers and actual row paths.

[Interactive demo](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-nested-objects-and-arrays--docs) · [Example source](../src/stories/V2/examples/NestedCollections.tsx)

Change quantity or price, add and remove a row, enter item and supplier names, and submit to inspect the JSON.

```tsx
import { useState } from "react";
import { createAutoForma } from "autoforma-react";

type Order = { supplier: { name: string }; lines: { item: string; qty: number | null; price: number | null; total: number }[] };
const order = createAutoForma<Order>();
const orderSchema = order.defineSchema([
  { type: "object", name: "supplier", label: "Supplier", fields: [
    { type: "text", name: "name", label: "Supplier name", required: true },
  ] },
  { type: "array", name: "lines", label: "Order lines", initialValue: [{}], rules: { minLength: 1 }, fields: [
    { type: "text", name: "item", label: "Item", required: true },
    { type: "number", name: "qty", label: "Quantity", initialValue: 1, required: true, rules: { min: 1, integer: true } },
    { type: "number", name: "price", label: "Price", initialValue: 12, required: true, rules: { min: 0 } },
    { type: "number", name: "total", label: "Total", initialValue: 12, readonly: true },
  ] },
]);
const orderChanges = order.defineFieldChanges({
  "lines.qty": ({ path, getValues, setValue }) => {
    const i = Number(path.split(".")[1]);
    setValue(`lines.${i}.total`, (getValues(`lines.${i}.qty`) ?? 0) * (getValues(`lines.${i}.price`) ?? 0), { shouldDirty: true });
  },
  "lines.price": ({ path, getValues, setValue }) => {
    const i = Number(path.split(".")[1]);
    setValue(`lines.${i}.total`, (getValues(`lines.${i}.qty`) ?? 0) * (getValues(`lines.${i}.price`) ?? 0), { shouldDirty: true });
  },
});
export default function OrderExample() {
  const [values, setValues] = useState<Order | null>(null);
  return <div className="autoforma-example">
    <order.Form schema={orderSchema} onFieldChange={orderChanges} onSubmit={setValues} />
    {values && <pre aria-label="Submitted values">{JSON.stringify(values, null, 2)}</pre>}
  </div>;
}
```

## Validation and async rules

Combine declarative rules, a required-message override, and async application validators. A checkbox must be explicitly validated when acceptance is mandatory.

[Interactive demo](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-validation-and-async-rules--docs) · [Example source](../src/stories/V2/examples/AsyncValidation.tsx)

Enter taken as the username, accept the terms and submit. Replace it with available and submit again.

```tsx
import { useState } from "react";
import { createAutoForma } from "autoforma-react";

const account = createAutoForma<{ username: string; accepted: boolean }>();
const accountSchema = account.defineSchema([
  { type: "text", name: "username", label: "Username", required: "Enter a username", rules: { minLength: 3 } },
  { type: "checkbox", name: "accepted", label: "Accept terms", initialValue: false },
]);
const validators = account.defineValidators({
  username: async ({ value }) => {
    await new Promise(resolve => setTimeout(resolve, 30));
    return value?.toLowerCase() === "taken" ? "Username is unavailable" : undefined;
  },
  accepted: ({ value }) => value ? undefined : "Accept the terms",
});
export default function ValidationExample() {
  const [saved, setSaved] = useState(false);
  return <div className="autoforma-example">
    <account.Form schema={accountSchema} validate={validators} onSubmit={() => setSaved(true)} />
    {saved && <p role="status">Account saved</p>}
  </div>;
}
```

## Edit forms and external save

Load existing record values, manage dirty state, submit and reset from an external toolbar, and toggle readonly. This is the pattern for application-owned Create/Edit pages.

[Interactive demo](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-edit-forms-and-external-save--docs) · [Example source](../src/stories/V2/examples/ExternalActions.tsx)

Edit the record name; observe the dirty indicator. Load another record, toggle readonly, and use Save externally or Reset.

```tsx
import { useRef, useState } from "react";
import { createAutoForma, type TypedFormRef } from "autoforma-react";

const record = createAutoForma<{ name: string; enabled: boolean }>();
const recordSchema = record.defineSchema([
  { type: "text", name: "name", label: "Record name", required: true },
  { type: "checkbox", name: "enabled", label: "Enabled" },
]);
export default function RecordExample() {
  const ref = useRef<TypedFormRef<{ name: string; enabled: boolean }>>(null);
  const [values, setValues] = useState({ name: "First record", enabled: true });
  const [readonly, setReadonly] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState("");
  const [submitted, setSubmitted] = useState<{ name: string; enabled: boolean } | null>(null);
  return <div className="autoforma-example">
    <p role="status">{dirty ? "Unsaved changes" : "Clean"}</p>
    <record.Form ref={ref} values={values} valuesMode="reset" readonly={readonly} schema={recordSchema}
      asForm={false} submitButton={false} onDirty={setDirty} onSubmit={setSubmitted} />
    <button type="button" onClick={async () => {
      try { setResult((await ref.current?.submit())?.status ?? "Not ready"); }
      catch { setResult("Save failed"); }
    }}>Save externally</button>
    <button type="button" onClick={() => ref.current?.reset()}>Reset</button>
    <button type="button" onClick={() => setValues({ name: "Second record", enabled: false })}>Load another record</button>
    <button type="button" onClick={() => setReadonly(v => !v)}>{readonly ? "Enable editing" : "Make readonly"}</button>
    {result && <p>Result: {result}</p>}
    {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
  </div>;
}
```

## Dependent fields and dynamic schema

Populate city options when country changes; the schema updater receives a dependency snapshot and AbortSignal. A field-change handler clears the old city value.

[Interactive demo](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-dependent-fields-and-dynamic-schema--docs) · [Example source](../src/stories/V2/examples/DependentFields.tsx)

Switch between United States and Jordan, then select a city. The previous selection is cleared and only the current country's options are offered.

```tsx
import { createAutoForma, type AnyFieldSchema, type UpdateFieldSchemaHandler } from "autoforma-react";

const address = createAutoForma<{ country: string; city: string }>();
const addressSchema = address.defineSchema([
  { type: "select", name: "country", label: "Country", initialValue: "US", options: [{ label: "United States", value: "US" }, { label: "Jordan", value: "JO" }] },
  { type: "select", name: "city", label: "City", dependsOn: ["country"], options: [] },
]);
const updateCity: UpdateFieldSchemaHandler<AnyFieldSchema> = async ({ values, signal }) => {
  await new Promise(resolve => setTimeout(resolve, values.country === "US" ? 160 : 30));
  if (signal.aborted) return;
  return { label: values.country === "JO" ? "City in Jordan" : "City in the US", options:
    values.country === "JO" ? [{ label: "Amman", value: "AMM" }] : [{ label: "Chicago", value: "CHI" }] };
};
const addressChanges = address.defineFieldChanges({ country: ({ setValue }) => setValue("city", "") });
const addressUpdates = { city: updateCity };

export default function AddressExample() {
  return <div className="autoforma-example"><address.Form schema={addressSchema} updateFieldSchema={addressUpdates}
    onFieldChange={addressChanges} onSubmit={values => console.log(values)} /></div>;
}
```

## Custom fields and layouts

Register an application-specific resource selector and a transparent section layout with definePlugin. The renderer uses the supplied RHF control, actual field name, accessibility and readonly.

[Interactive demo](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-custom-fields-and-layouts--docs) · [Example source](../src/stories/V2/examples/CustomPlugin.tsx)

Enter a transfer title, select a warehouse and Save. Replace the local options with an application-owned resource lookup in your own plugin.

```tsx
import { useId, useState } from "react";
import { createAutoForma, definePlugin, Controller, SchemaRenderer, getChildSchema, type AnyFieldSchema } from "autoforma-react";

interface Resource extends AnyFieldSchema { type: "resource"; resource: "warehouses" }
interface Section extends AnyFieldSchema { type: "section"; layout: true }
const plugin = definePlugin({
  name: "resource-ui",
  uiConfig: { labels: { submit: "Save" } },
  fieldTypes: [{
    type: "section", kind: "layout", renderer: ({ fieldSchema }) => (
      <section><h3>{fieldSchema.label}</h3><SchemaRenderer schema={getChildSchema(fieldSchema)} /></section>
    ),
  }, {
    type: "resource", kind: "data",
    defaultValue: () => "",
    validateSchema: field => (field as Resource).resource === "warehouses" ? undefined : "Unsupported resource",
    renderer: function Warehouse({ fieldSchema, control }) {
      const id = useId();
      return <Controller name={fieldSchema.name} control={control} render={({ field, fieldState }) => (
        <div><label htmlFor={id}>{fieldSchema.label}</label>
          <select {...field} id={id} value={field.value ?? ""} disabled={fieldSchema.readonly}
            aria-invalid={!!fieldState.error}>
            <option value="">Choose a warehouse</option>
            <option value="central">Central warehouse</option>
            <option value="north">North warehouse</option>
          </select>
          {fieldState.error && <span role="alert">{fieldState.error.message}</span>}
        </div>
      )} />;
    },
  }],
});
const custom = createAutoForma<{ title: string; warehouse: string }, Resource | Section>({ plugins: [plugin] });
const customSchema = custom.defineSchema([
  { type: "section", layout: true, name: "general", label: "Stock transfer", fields: [
    { type: "text", name: "title", label: "Transfer title", required: true },
    { type: "resource", resource: "warehouses", name: "warehouse", label: "Warehouse", required: true },
  ] },
]);
export default function PluginExample() {
  const [saved, setSaved] = useState("");
  return <div className="autoforma-example">
    <custom.Form schema={customSchema} onSubmit={v => setSaved(v.warehouse)} />
    {saved && <p role="status">Saved: {saved}</p>}
  </div>;
}
```

## Direct AutoForm and form context

Use AutoForm directly when a reusable factory is unnecessary. Descendant components share the same form runtime with useAutoFormContext; useWatch subscribes only to the selected field.

[Interactive demo](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-direct-autoform-and-form-context--docs) · [Example source](../src/stories/V2/examples/DirectForm.tsx)

Type a name and see the live greeting update. Use Clear to update the value through the context, then submit.

```tsx
import { useState } from "react";
import { AutoForm, useAutoFormContext, useWatch, type TypedSchema } from "autoforma-react";

interface Profile {
  name: string;
}

const schema: TypedSchema<Profile> = [
  { name: "name", type: "text", label: "Name", required: true },
];

function FormActions() {
  const { control, setValue } = useAutoFormContext<Profile>();
  const name = useWatch({ control, name: "name" });
  return (
    <>
      <p role="status">Hello, {name || "guest"}!</p>
      <button type="button" onClick={() => setValue("name", "", { shouldDirty: true })}>
        Clear
      </button>
    </>
  );
}

export default function DirectFormExample() {
  const [submitted, setSubmitted] = useState<Profile | null>(null);
  return (
    <div className="autoforma-example">
      <AutoForm<Profile> schema={schema} onSubmit={setSubmitted}>
        <FormActions />
      </AutoForm>
      {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
    </div>
  );
}
```

## Custom renderers and UI configuration

Keep the form engine independent of your design system. Override text rendering with a shared plugin, wrap every field, and customize button labels. The same pattern can bind Mantine inputs in an external project.

[Interactive demo](https://sajinael98.github.io/autoforma-react/?path=/docs/examples-custom-renderers-and-ui-configuration--docs) · [Example source](../src/stories/V2/examples/UiOverrides.tsx)

Enter a customer name and submit with Save customer. Clear the name to see the accessible validation error in the custom renderer.

```tsx
import { useId, useState } from "react";
import {
  createAutoForma, definePlugin, Controller, type AnyFieldSchema,
  type CustomFieldRendererProps,
} from "autoforma-react";

interface Customer {
  name: string;
  active: boolean;
}

// Replace the native input below with your design-system component.
function TextInput({ fieldSchema, control }: CustomFieldRendererProps<AnyFieldSchema>) {
  const id = useId();
  return (
    <Controller
      name={fieldSchema.name}
      control={control}
      render={({ field, fieldState }) => (
        <div>
          <label htmlFor={id}>{fieldSchema.label}</label>
          <input
            {...field}
            id={id}
            value={field.value ?? ""}
            readOnly={fieldSchema.readonly}
            aria-invalid={!!fieldState.error}
            placeholder={fieldSchema.placeholder}
            style={{ border: "1px solid #64748b", borderRadius: 6 }}
          />
          {fieldState.error && <span role="alert">{fieldState.error.message}</span>}
        </div>
      )}
    />
  );
}

const ui = definePlugin({
  name: "customer-ui",
  uiConfig: {
    renderersByType: { text: TextInput },
    fieldWrapper: ({ children }) => <div style={{ marginBlock: 12 }}>{children}</div>,
    labels: { submit: "Save customer" },
  },
});

const CustomerForm = createAutoForma<Customer>({ plugins: [ui] });
const schema = CustomerForm.defineSchema([
  { name: "name", type: "text", label: "Customer name", required: "Name is required", placeholder: "Acme" },
  { name: "active", type: "checkbox", label: "Active", initialValue: true },
]);

export default function UiExample() {
  const [submitted, setSubmitted] = useState<Customer | null>(null);
  return (
    <div className="autoforma-example">
      <CustomerForm.Form schema={schema} onSubmit={setSubmitted} />
      {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
    </div>
  );
}
```

## Extension and performance guidance

Use a plugin to adapt your UI library without importing that UI library into AutoForma. A renderer must forward the actual field name, control, value, change/blur/ref, accessibility and readonly behavior. Later plugins win, then form-local uiConfig wins; exact path overrides normalized path, then type. Use stable row IDs in custom arrays and getChildSchema for child rendering.

Schema updates are for presentation (options, labels, visibility, readonly and metadata), not changing field identity, data types, children, or compiled validation rules. Use onFieldChange for data changes; conditional rules use rules.when. Implement actual request cancellation in your application and pass the provided AbortSignal to fetch; stale results are ignored.

For exhaustive contracts and lifecycle details see [API references](https://sajinael98.github.io/autoforma-react/?path=/docs/api-form-and-factory--docs), [architecture](../ARCHITECTURE.md), and [migration](../MIGRATION.md).
