# Validation and lifecycle

Native RHF validation runs first, then the compiled declarative, plugin and user validators stop at the first failure per path. Normalized rules run for each existing row; exact user validators override normalized user validators for that row. These custom and declarative validators run during submission.

```tsx
const validators = factory.defineValidators({
  "lines.quantity": ({ value }) =>
    (value ?? 0) > 0 ? undefined : "Quantity must be positive",
  "lines.0.item": async ({ value }) =>
    value ? undefined : "First item is required",
});
```

Optional blank scalar values skip range, length and pattern rules. Required can be a custom error string; false is a present checkbox value. Use rules.when for conditional validation, including hidden fields. The model does not replace server validation.

External action bars can use the typed ref with asForm and submitButton disabled.

```tsx
const result = await ref.current?.submit();
if (result?.status === "submitted") {
  console.log(result.values);
} else if (result?.status === "invalid") {
  console.log(result.errors);
}
```

Concurrent submissions reuse an in-flight promise. Reset through the typed runtime cancels obsolete asynchronous validation before the save callback begins. A save already in progress cannot be undone by reset. Unexpected failures reject the promise and can trigger onSubmitError; handle the rejection in external actions.

## Complete runnable examples

- [Validation and async rules](#/async)
- [Edit forms and external save](#/external-actions)
