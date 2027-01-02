# Field schema

Prefer TypedSchema and the model-bound defineSchema function. AnyFieldSchema is the runtime extensibility contract; FormFieldSchema describes built-in types.

| Property | Meaning |
| --- | --- |
| name | Relative data key or layout identity |
| type | Built-in or registered type |
| label | Accessible label or container legend |
| initialValue | Optional data default |
| description, placeholder | Input guidance |
| required | Presence rule, boolean or custom message |
| rules | Declarative validation, described below |
| options | Select labels and string values |
| step | Number input step |
| valueAsNumber | Number output conversion; AutoForm enables it |
| readonly | Readonly UI, inherited by descendants |
| visible | Presentation visibility; does not remove data |
| dependsOn | Root-normalized dependency paths |
| meta | Application-specific configuration |
| fields | Children for objects, arrays and layouts |
| layout | True for a registered transparent custom layout |

Rules include integer, min, max, minLength, maxLength, pattern (RegExp), messages, and when (a predicate receiving path and root values). Required is not an assertion that a checkbox is checked. Add a validator for acceptance. Dates, emails and URLs use native input types; add explicit application rules where needed.

Typed models improve compile-time safety but do not guarantee that every model property has been declared or that arbitrary model data has been validated.

## Complete runnable examples

- [Built-in fields](#/built-in)
- [Nested objects and arrays](#/nested)
