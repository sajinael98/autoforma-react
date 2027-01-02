# Getting started

AutoForma React 2 is a headless, schema-driven form engine. Start in an existing React + TypeScript project or create a new one with Vite.

## Install

```bash
npm create vite@latest my-app -- --template react-ts
cd my-app
npm install
npm install autoforma-react@next react-hook-form
npm run dev
```

Already have a React app? Run only the library install command. React and React DOM 18–19 and React Hook Form 7.79+ (7.x) are required peers. The `next` npm dist-tag points to the v2 release candidate. No additional CSS, provider, Mantine, or backend framework is required.

## Your first form

1. Define the TypeScript model which will hold the form values.
2. Create the model-bound factory outside the React component.
3. Use its defineSchema method to describe the inputs, labels, defaults, and validation.
4. Render the factory's Form and handle typed onSubmit values in your application.

Replace `src/App.tsx` with the complete source below. The default export is a runnable component.

<!-- live-example -->
<!-- example-source -->

## What happens when you submit?

The library checks the schema, manages inputs using one React Hook Form instance, and validates the data. The onSubmit callback receives the typed object. Try entering Coffee and 15 above:

```json
{
  "name": "Coffee",
  "price": 15,
  "active": true
}
```

Replace setSubmitted with an async function calling your own API. The library does not call an API automatically. If native rendering is not suitable for your application, use plugins or uiConfig to integrate your own controls.

## Choose the right API

- `createAutoForma<T>()`: reuse model-bound schemas, validators, field changes, context and plugins.
- `AutoForm<T>`: render a typed form directly without creating a factory.
- `TypedFormRef<T>`: submit, reset, read or update values through an external toolbar.
- `useAutoFormContext<T>()`: access the same form runtime inside descendants.

Keep immutable schemas, factory instances and shared plugin configuration stable outside rendering whenever possible. TypeScript describes the data contract; it does not generate the runtime schema automatically.

## Next steps

- [Explore all live examples with complete code](#/examples).
- [Build application-owned Create/Edit pages](#/external-actions).
- [Integrate a custom UI design system](#/ui-overrides).

For the full prop and type contracts, open the API section.
