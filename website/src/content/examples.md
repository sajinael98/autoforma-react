# Examples

Every example is a live form and includes its complete, copyable TypeScript component. The examples use the same code exercised by our interaction tests.

Start with the basic product form and progress to nested records, callbacks, and custom UI.

| Example | What you will learn |
| --- | --- |
| [Basic product form](#/product) | Start with a typed model, define your schema once, and render a complete form. The form manages values, validation and submission without requiring a UI framework. |
| [Built-in fields](#/built-in) | Explore every native scalar input, validation rules, and transparent layout groups. Group names do not appear in submitted data. |
| [Nested objects and arrays](#/nested) | Build a purchase order with a nested supplier object and an editable array of line items. Calculated totals use typed field-change handlers and actual row paths. |
| [Validation and async rules](#/async) | Combine declarative rules, a required-message override, and async application validators. A checkbox must be explicitly validated when acceptance is mandatory. |
| [Edit forms and external save](#/external-actions) | Load existing record values, manage dirty state, submit and reset from an external toolbar, and toggle readonly. This is the pattern for application-owned Create/Edit pages. |
| [Dependent fields and dynamic schema](#/dependent-fields) | Populate city options when country changes; the schema updater receives a dependency snapshot and AbortSignal. A field-change handler clears the old city value. |
| [Custom fields and layouts](#/custom-plugin) | Register an application-specific resource selector and a transparent section layout with definePlugin. The renderer uses the supplied RHF control, actual field name, accessibility and readonly. |
| [Direct AutoForm and form context](#/context) | Use AutoForm directly when a reusable factory is unnecessary. Descendant components share the same form runtime with useAutoFormContext; useWatch subscribes only to the selected field. |
| [Custom renderers and UI configuration](#/ui-overrides) | Keep the form engine independent of your design system. Override text rendering with a shared plugin, wrap every field, and customize button labels. The same pattern can bind Mantine inputs in an external project. |

## Run the examples in your application

```bash
npm install autoforma-react@next react-hook-form
```

Open an example, copy **Complete source code** into a new TSX file, import its default export in your app, and render it. React and React DOM 18–19 are peer dependencies. The demo styles are kept in this documentation website; the engine does not depend on a design system.
