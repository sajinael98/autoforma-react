# Dependencies and field changes

Use defineFieldChanges for synchronous business calculations. Handlers receive a typed path, value, getValues, setValue, setValues and setError. Names may be normalized or actual indexed paths. Reuse stable handler objects. Synchronous cycles and duplicate notifications are suppressed.

Use dependsOn with updateFieldSchema for reactive presentation. An updater receives the actual path, read-only base fieldSchema, a map keyed by the declared dependency paths, and AbortSignal. Nested dependencies resolve within the common ancestor row.

```tsx
const updates = {
  city: async ({ values, signal }) => {
    const cities = await loadCities(values.country, signal);
    return { options: cities };
  },
};
```

This illustrative loader is supplied by the application. Ignore stale responses and pass signal to fetch. Errors from current requests go to onSchemaError. Changes to dependent values themselves belong in onFieldChange; changing options does not automatically clear a selected value.

Runtime patches can adjust label, options, visibility, readonly, description, placeholder and metadata. Identity, type, layout, children, initialValue, numeric conversion, required and compiled rules remain stable. Use conditional rules for conditional validation.

## Complete runnable examples

- [Dependent fields and dynamic schema](#/dependent-fields)
- [Nested objects and arrays](#/nested)
