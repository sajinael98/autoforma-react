import { useId, useState } from "react";
import {
  createAutoForma, definePlugin, Controller, type AnyFieldSchema,
  type CustomFieldRendererProps,
} from "autoforma-react";

interface Customer {
  name: string;
  active: boolean;
}

// Replace the native input below with your design-system component.
function TextInput({ fieldSchema, control }: CustomFieldRendererProps<AnyFieldSchema>) {
  const id = useId();
  return (
    <Controller
      name={fieldSchema.name}
      control={control}
      render={({ field, fieldState }) => (
        <div>
          <label htmlFor={id}>{fieldSchema.label}</label>
          <input
            {...field}
            id={id}
            value={field.value ?? ""}
            readOnly={fieldSchema.readonly}
            aria-invalid={!!fieldState.error}
            placeholder={fieldSchema.placeholder}
            style={{ border: "1px solid #64748b", borderRadius: 6 }}
          />
          {fieldState.error && <span role="alert">{fieldState.error.message}</span>}
        </div>
      )}
    />
  );
}

const ui = definePlugin({
  name: "customer-ui",
  uiConfig: {
    renderersByType: { text: TextInput },
    fieldWrapper: ({ children }) => <div style={{ marginBlock: 12 }}>{children}</div>,
    labels: { submit: "Save customer" },
  },
});

const CustomerForm = createAutoForma<Customer>({ plugins: [ui] });
const schema = CustomerForm.defineSchema([
  { name: "name", type: "text", label: "Customer name", required: "Name is required", placeholder: "Acme" },
  { name: "active", type: "checkbox", label: "Active", initialValue: true },
]);

export default function UiExample() {
  const [submitted, setSubmitted] = useState<Customer | null>(null);
  return (
    <div className="autoforma-example">
      <CustomerForm.Form schema={schema} onSubmit={setSubmitted} />
      {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
    </div>
  );
}
