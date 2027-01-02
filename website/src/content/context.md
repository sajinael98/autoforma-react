# Direct AutoForm and form context

Use AutoForm directly when a reusable factory is unnecessary. Descendant components share the same form runtime with useAutoFormContext; useWatch subscribes only to the selected field.

## Live example

Type a name and see the live greeting update. Use Clear to update the value through the context, then submit.

<!-- live-example -->

## Complete source code

Copy this component into a React + TypeScript project with `autoforma-react@next` and `react-hook-form` installed. Render the default export in your application. Example styling on this page is documentation-only.

<!-- example-source -->
