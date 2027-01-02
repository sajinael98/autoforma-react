import type { ControllerRenderProps } from "react-hook-form";
import type { AnyFieldSchema, FormValues, SelectFieldSchema } from "../../types/form.types.js";
import { useFormConfig } from "../FormGenerator/FormConfigContext.js";

type LeafProps = {
  fieldSchema: AnyFieldSchema;
  field: ControllerRenderProps<FormValues>;
  id: string;
  errorId?: string;
};

export function NativeInput({ fieldSchema, field, id, errorId }: LeafProps) {
  const { uiConfig } = useFormConfig();
  const accessibility = {
    id,
    "aria-invalid": Boolean(errorId),
    "aria-describedby": [fieldSchema.description ? `${id}-description` : undefined, errorId].filter(Boolean).join(" ") || undefined,
    "aria-required": Boolean(fieldSchema.required),
  };
  if (fieldSchema.type === "select") {
    return (
      <select {...field} {...accessibility} value={field.value ?? ""} disabled={fieldSchema.readonly}>
        <option value="">{fieldSchema.placeholder ?? uiConfig?.labels?.selectPlaceholder ?? "Choose..."}</option>
        {(fieldSchema as SelectFieldSchema).options?.map(opt =>
          <option key={opt.value} value={opt.value}>{opt.label}</option>)}
      </select>
    );
  }

  if (fieldSchema.type === "textarea") {
    return <textarea {...field} {...accessibility} value={field.value ?? ""} readOnly={fieldSchema.readonly}
      placeholder={fieldSchema.placeholder} />;
  }
  const type = fieldSchema.type === "datetime" ? "datetime-local" : fieldSchema.type;
  if (type === "checkbox") {
    return (
      <input {...accessibility} type="checkbox" name={field.name} ref={field.ref}
        checked={Boolean(field.value)} disabled={fieldSchema.readonly}
        onBlur={field.onBlur} onChange={event => field.onChange(event.target.checked)} />
    );
  }
  const numeric = type === "number" && fieldSchema.valueAsNumber;
  return (
    <input {...field} {...accessibility} type={type} value={field.value ?? ""}
      readOnly={fieldSchema.readonly} placeholder={fieldSchema.placeholder}
      step={type === "number" ? fieldSchema.step ?? (fieldSchema.rules?.integer ? 1 : numeric ? "any" : undefined) : undefined}
      min={type === "number" ? fieldSchema.rules?.min : undefined}
      max={type === "number" ? fieldSchema.rules?.max : undefined}
      onChange={event => field.onChange(numeric
        ? (Number.isNaN(event.target.valueAsNumber) ? null : event.target.valueAsNumber)
        : event.target.value)}
    />
  );
}

