# Dependent fields and dynamic schema

Populate city options when country changes; the schema updater receives a dependency snapshot and AbortSignal. A field-change handler clears the old city value.

## Live example

Switch between United States and Jordan, then select a city. The previous selection is cleared and only the current country's options are offered.

<!-- live-example -->

## Complete source code

Copy this component into a React + TypeScript project with `autoforma-react@next` and `react-hook-form` installed. Render the default export in your application. Example styling on this page is documentation-only.

<!-- example-source -->
