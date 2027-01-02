# Form and factory

`AutoForm<T, Custom>` and `createAutoForma<T, Custom>()` are the recommended public entry points.

The factory returns Form, defineSchema, defineValidators, defineFieldChanges and useFormContext. Factory plugins and form-local plugins are combined.

| Property | Contract |
| --- | --- |
| schema | Typed model-driven schema |
| values | External default values |
| valuesMode | initial or reset |
| valuesPolicy | schema or preserve |
| onSubmit | Required sync/async save handler |
| validate | Path-indexed sync/async validators |
| onError | Flat actual-path errors from submission |
| onSubmitError | Unexpected validation/save failure |
| onDirty | Dirty-state change observer |
| onFieldChange | Typed path-indexed change handlers |
| updateFieldSchema | Path-indexed presentation update handlers |
| onSchemaError | Dynamic schema callback failure |
| onFieldChangeError | Field-change callback failure |
| uiConfig | Local UI override |
| plugins | Per-form plugin registrations |
| readonly | Inherited readonly UI |
| asForm | Native form boundary; true by default |
| submitButton | true, false or explicit React node |
| children | Rendered inside shared RHF/runtime providers |

## Typed ref

TypedFormRef exposes RHF methods except handleSubmit, plus submit(), which returns a promise containing a discriminated submitted, invalid or cancelled result. It includes reset, getValues, setValue, setError, clearErrors, trigger, control and formState.

Use useAutoFormContext or the factory context hook for the same runtime inside descendants. The exported RHF useFormContext is a lower-level hook and its raw reset is not the cancellation-aware typed reset. Subscribe with useFormState or useWatch rather than watching the whole form unnecessarily.

## Complete runnable examples

- [Basic product form](#/product)
- [Direct AutoForm and form context](#/context)
- [Edit forms and external save](#/external-actions)
