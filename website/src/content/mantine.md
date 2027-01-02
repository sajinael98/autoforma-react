# Mantine integration

AutoForma does not depend on Mantine. You can build a design-system adapter with the public renderer API instead of changing the engine.

Install Mantine into a compatible React project. Mantine 9 requires React 19.2+; for React 18, choose a Mantine release that supports it.

```bash
npm install @mantine/core @mantine/hooks
```

## Live example

The form below uses a Mantine `TextInput` bound to React Hook Form with `Controller`. An application-specific plugin registers it by field type. The application owns the Mantine provider and CSS. Required errors, readonly and submitting still belong to AutoForma.

<!-- live-example -->

## Complete source code

Copy the component into your own app. Use `MantineProvider` at the application root and import Mantine styles once. The example wraps the provider itself so it also works independently.

<!-- example-source -->

## Extending the adapter

Use the exact same approach for `NumberInput`, `Select`, date inputs and business resource selectors. Preserve the field's data contract (for example, numeric fields can use null for empty values). Register custom data or layout types when the field has application-specific behavior.

See [UI configuration](#/ui-api) and [custom plugins](#/custom-plugin) for more information.
