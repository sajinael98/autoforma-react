# Migrate from 1.x to AutoForma 2

The v2 API is `AutoForm<Model>` or a model-bound `createAutoForma<Model>()`. The former `FormGenerator` remains as an intentionally lower-level compatibility adapter, backed by the same rendering engine. No second engine or separate React Hook Form instance is introduced.

## Recommended integration

1. Install the new local tarball in an external React application first. After the release is actually published, use `npm install autoforma-react@next`. The current stable tag is not changed by a prerelease.
2. Use a TypeScript model for each form. Define the schema once outside render.
3. Move shared design-system renderers into an AutoForma plugin owned by the application. The core package remains independent of the application and its design system.
4. Use `asForm={false}`, `submitButton={false}`, and the typed ref for resource action bars.
5. Bind `readonly` to workflow state; enforce actual permissions on the server.
6. For edit forms, opt in to `valuesMode="reset"` when fetched records should replace the local draft. Use `valuesPolicy="preserve"` only if unknown fields should remain in form values.

## Deliberate changes

| Area | V2 behavior |
|---|---|
| Native form | AutoForm defaults to a native form; disable it for a nested form or action bar. |
| Number | AutoForm emits number/null, not native strings. Use model numeric types. |
| Schema | Relative simple names, transparent layouts, compile-time and runtime checks. |
| Layout | `group`, or a plugin layout with `layout: true`, has no own value. Use `getChildSchema` for custom layout/container renderers. |
| Validation | `required` and declarative rules compile into validators, with isolated container errors. Hidden values are retained; conditional rules are explicit. |
| Submission | `submit()` returns a discriminated result; rejected save callbacks still reject. |
| Dynamic updates | Presentation patches only; defaults, required rules and layout identity stay stable. |
| Runtime peers | React/RHF stay external. RHF 7.79+ is required for the computed dependency watcher. |
| Extension | Per-form plugin registries, with optional schema/default/value hooks. |

## Custom section renderer

A custom section's field name is render identity, not a data field. Register it as a layout and call `getChildSchema(fieldSchema)` inside the renderer to resolve children correctly, especially inside nested objects and arrays.

## Limits and review

The form model helps TypeScript verify field names and value types, but it does not guarantee every required model property was declared in the schema. Runtime constraints still need schema/validator definitions. Backend authorization, persistence, posting/cancellation and server validation stay outside the library. Revalidate application-specific custom renderer behavior and browser interaction before a production rollout.
