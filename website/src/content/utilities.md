# Utilities and hooks

The following exports support custom renderers, diagnostics, and advanced integrations. Everyday forms only need `AutoForm` or `createAutoForma`.

## Schema compilation

| Export | Purpose |
| --- | --- |
| compileSchema | Compile and validate a runtime schema; throws SchemaError for invalid schemas. |
| schemaDefaults | Build values from compiled defaults and optionally supplied data. |
| combineValidators | Compose validator functions, using the first failure per path. |
| SchemaError | Structured compiler error with schema issues. |
| generateInitialValues | Lower-level default-value generation for runtime fields. |

## Path and layout helpers

| Export | Purpose |
| --- | --- |
| normalizeFieldPath | Convert actual indexed paths to normalized field paths. |
| normalizeDependsOn | Normalize declared dependency paths. |
| getChildSchema | Resolve children of objects, transparent layouts, or a specific array row. |
| isLayoutField | Determine whether a field is a transparent layout. |
| getContainerErrorPath | Resolve the dedicated container-level validation error path. |
| SchemaRenderer | Render a resolved schema within the existing form runtime. |

## Form context and React Hook Form

| Export | Purpose |
| --- | --- |
| useAutoFormContext | Typed, cancellation-aware form methods. |
| Controller / useController | Connect controlled design-system inputs. |
| useFormContext | Access the underlying React Hook Form instance. |
| useFormState | Subscribe to specific errors, dirtiness or submission state. |
| useWatch | Subscribe to selected values. |
| useFieldArray | Manage rows in a custom collection renderer. |

Avoid subscribing to all values unless a component really needs every field. Keep schemas, plugins and registered functions stable. See [Direct form & context](#/context), [Nested objects & arrays](#/nested) and [Mantine integration](#/mantine).

## Plugin helpers

`definePlugin` defines a named registration. `createPluginRegistry` merges registrations and detects duplicate names. `mergeUiConfig` merges renderer and label overrides. See [UI configuration & plugins](#/ui-api).

## Exported types

The TypeScript declarations are the authoritative contract for the current package. The principal v2 types are `TypedSchema`, `TypedFormProps`, `TypedFormRef`, `TypedValidators`, `TypedFieldChanges`, `TypedUiConfig`, `TypedRendererProps`, `RulePath`, `DynamicFormProps`, `AutoFormaPlugin`, `FieldTypeDefinition`, `PluginRegistry`, `CompiledSchema`, `CompileSchemaOptions`, `SchemaIssue`, `AnyFieldSchema`, `FieldRules`, `SubmitResult`, `UiConfig`, and `FormLabels`.

Legacy compatibility exports still exist in this release candidate; see the [migration guide](#/migration) instead of starting new integrations with them.
