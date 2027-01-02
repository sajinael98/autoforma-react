# UI configuration and plugins

| Option | Purpose |
| --- | --- |
| renderersByName | Override at exact or normalized field path |
| renderersByType | Override every field of a given type |
| fieldWrapper | Wrap rendered fields while preserving children |
| labels | Override submit, add, remove and selectPlaceholder |

Renderer priority is exact indexed name, normalized name, then field type. Later plugins override earlier registrations; local uiConfig wins. A duplicate plugin name is rejected.

`definePlugin` accepts a unique name, uiConfig, layoutTypes and fieldTypes. A field type definition may provide kind (data or layout), renderer, defaultValue, validateSchema and validateValue.

Custom renderers receive fieldSchema and control; the name is the full resolved runtime path. Use Controller or useController with its control, attach accessible labels and show field errors. Keep readonly behavior consistent; do not drop readonly values from RHF by disabling the Controller itself.

Use getChildSchema(fieldSchema) for custom object and layout renderers, and getChildSchema(fieldSchema, rowIndex) for an array row. Use getContainerErrorPath to subscribe to container-level errors without overwriting the child error tree.

## Complete runnable examples

- [Custom renderers and UI configuration](#/ui-overrides)
- [Custom fields and layouts](#/custom-plugin)
