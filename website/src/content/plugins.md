# Plugins and custom renderers

Build design-system bindings as plugins outside the library. Extend AnyFieldSchema with a discriminated type for custom fields. A custom layout also declares layout: true; it is transparent to form data.

```tsx
  definePlugin, SchemaRenderer, getChildSchema,
  type AnyFieldSchema,
} from "autoforma-react";

interface Section extends AnyFieldSchema {
  type: "section";
  layout: true;
}

const sections = definePlugin({
  name: "sections",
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

Register with createAutoForma or the plugins form prop. For a data renderer use Controller (or useController), the supplied control and the actual fieldSchema.name. Apply readonly, labels and error text in the custom UI. For collection renderers use useFieldArray and stable row ids.

Plugin schema hooks and defaults must be pure; value validators may be asynchronous. Never rely on a UI state or a plugin's validator for backend authorization.

## Complete runnable examples

- [Custom fields and layouts](#/custom-plugin)
- [Custom renderers and UI configuration](#/ui-overrides)
