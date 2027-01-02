# Schema and values

| Schema type | Form value |
| --- | --- |
| text, textarea, email, password, url, tel | String |
| date, datetime, time | Native input string |
| select | String option value |
| number | Number or null when cleared in AutoForm |
| checkbox | Boolean |
| object | Nested object |
| array | Array of object rows |
| group | No own value; children share parent scope |

Use nullable numeric model properties where users can clear input.

## Relative names

Each data field's schema name is a simple segment, not a full dotted path. Create nested objects with object fields and collections with array fields. An example: a quantity inside an array named lines has runtime path `lines.0.quantity` and normalized path `lines.quantity`.

Layout groups and custom layouts are transparent to values. The compiler checks names, duplicate paths, field kinds, child structures, rules, options and cycles. Flat scalar arrays are not provided by the native array renderer.

## Initial values, editing and readonly

- initialValue supplies a field default; values supplies external record values.
- valuesMode defaults to initial. Select reset mode to replace drafts when incoming effective defaults change. Equal newly allocated records do not replace drafts.
- valuesPolicy defaults to schema; preserve keeps extra properties. Existing row metadata is retained under the default policy.
- readonly is inherited from the form and ancestors. Built-in inputs preserve readonly values; custom controls must implement readonly.
- visible: false hides a field without deleting its value. Hidden fields can still validate.

## Complete runnable examples

- [Built-in fields](#/built-in)
- [Nested objects and arrays](#/nested)
- [Edit forms and external save](#/external-actions)
