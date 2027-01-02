import { Controller, useFieldArray, useFormState } from "react-hook-form";
import { memo, useId, useMemo } from "react";
import type { AnyFieldSchema } from "../../types/form.types.js";
import { useFormConfig } from "../FormGenerator/FormConfigContext.js";
import { generateInitialValues, getChildSchema, isLayoutField, lookupPath } from "../../utils/formHelpers.js";
import { getContainerErrorPath } from "../../utils/validation.js";
import SchemaRenderer, { renderSchemaFields } from "../SchemaRenderer/SchemaRenderer.js";
import { findCustomRenderer } from "./ResolvedField.js";
import { NativeInput } from "./NativeInput.js";
import type { FieldProps } from "./types.js";

function useChildSchema(schema: AnyFieldSchema, rowIndex?: number) {
  return useMemo(() => getChildSchema(schema, rowIndex), [schema, rowIndex]);
}

const ObjectFieldRenderer = memo(function ObjectFieldRenderer({ fieldSchema }: FieldProps) {
  const schema = useChildSchema(fieldSchema);
  return <SchemaRenderer schema={schema} />;
});

const ArrayRow = memo(function ArrayRow({ fieldSchema, index, remove }: {
  fieldSchema: AnyFieldSchema;
  index: number;
  remove: (index: number) => void;
}) {
  const schema = useChildSchema(fieldSchema, index);
  const { uiConfig, updateFieldSchema } = useFormConfig();
  // RHF row IDs identify data rows, while native scalar names change when a row moves.
  // Retain those controllers; nested arrays, custom renderers, wrappers and dynamic fields
  // keep path-based keys because their own state may depend on the previous path.
  const relativeFields = fieldSchema.fields ?? [];
  const fieldKey = (field: AnyFieldSchema, childIndex: number) => {
    const pathBound = field.type === "array" || field.type === "object" || isLayoutField(field) ||
      uiConfig?.fieldWrapper || findCustomRenderer(field, uiConfig) || lookupPath(updateFieldSchema, field.name);
    return pathBound ? `path:${field.name}` : `row:${relativeFields[childIndex].name}`;
  };
  return (
    <div className="autoforma-array-row">
      {renderSchemaFields(schema, Boolean(fieldSchema.readonly), fieldKey)}
      {!fieldSchema.readonly && <button type="button" onClick={() => remove(index)}>{uiConfig?.labels?.remove ?? "Remove"}</button>}
    </div>
  );
});

const ArrayFieldRenderer = memo(function ArrayFieldRenderer({ fieldSchema, control }: FieldProps) {
  const { uiConfig } = useFormConfig();
  const { fields, append, remove } = useFieldArray({ name: fieldSchema.name, control });
  return (
    <div className="autoforma-array">
      {fields.map((item, index) => (
        <ArrayRow key={item.id} fieldSchema={fieldSchema} index={index} remove={remove} />
      ))}
      {!fieldSchema.readonly &&
        <button type="button" onClick={() => append(generateInitialValues(fieldSchema.fields ?? []))}>{uiConfig?.labels?.add ?? "Add"}</button>}
    </div>
  );
});

function ContainerField({ fieldSchema, control }: FieldProps) {
  const errorPath = getContainerErrorPath(fieldSchema.name);
  const names = useMemo(() => [fieldSchema.name, errorPath, `${fieldSchema.name}.root`], [fieldSchema.name, errorPath]);
  const containerState = useFormState({ control, name: names, exact: true });
  const { getFieldState } = useFormConfig();
  // Subscribe to this container, not every child value.
  const error = getFieldState(errorPath, containerState).error ??
    getFieldState(`${fieldSchema.name}.root`, containerState).error ??
    getFieldState(fieldSchema.name, containerState).error;
  const errorId = useId();
  return (
    <fieldset className="field-container" aria-describedby={error?.message ? errorId : undefined}>
      {fieldSchema.label && <legend>{fieldSchema.label}</legend>}
      {fieldSchema.description && <p>{fieldSchema.description}</p>}
      {fieldSchema.type === "object"
        ? <ObjectFieldRenderer fieldSchema={fieldSchema} control={control} />
        : <ArrayFieldRenderer fieldSchema={fieldSchema} control={control} />}
      {error?.message && <span id={errorId} className="error" role="alert">{error.message}</span>}
    </fieldset>
  );
}

export function NativeField({ fieldSchema, control }: FieldProps) {
  const id = useId();
  if (isLayoutField(fieldSchema)) {
    return <fieldset className="autoforma-layout">
      {fieldSchema.label && <legend>{fieldSchema.label}</legend>}
      {fieldSchema.description && <p>{fieldSchema.description}</p>}
      <ObjectFieldRenderer fieldSchema={fieldSchema} control={control} />
    </fieldset>;
  }
  if (fieldSchema.type === "object" || fieldSchema.type === "array") {
    return <ContainerField fieldSchema={fieldSchema} control={control} />;
  }
  return (
    <Controller name={fieldSchema.name} control={control} render={({ field, fieldState: { error } }) => (
      <div className="field-container">
        {fieldSchema.label && <label htmlFor={id}>{fieldSchema.label}</label>}
        {fieldSchema.description && <p id={`${id}-description`}>{fieldSchema.description}</p>}
        <NativeInput fieldSchema={fieldSchema} field={field} id={id} errorId={error ? `${id}-error` : undefined} />
        {error?.message && <span id={`${id}-error`} className="error" role="alert">{error.message}</span>}
      </div>
    )} />
  );
}

