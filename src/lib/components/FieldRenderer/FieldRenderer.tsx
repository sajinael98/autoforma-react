import {
  Controller, useFieldArray, useFormState, useWatch,
  type Control, type ControllerRenderProps,
} from "react-hook-form";
import {
  memo, useEffect, useId, useMemo, useState,
} from "react";
import type { FieldRendererProps } from "./types.js";
import type {
  AnyFieldSchema, FormValues, SelectFieldSchema, BaseFieldSchema, UpdateFieldSchemaHandler,
} from "../../types/form.types.js";
import { ReadonlyContext, useFormConfig } from "../FormGenerator/FormConfigContext.js";
import {
  generateInitialValues, lookupPath, normalizeDependsOn, equalValues, getChildSchema, isLayoutField,
} from "../../utils/formHelpers.js";
import SchemaRenderer from "../SchemaRenderer/SchemaRenderer.js";
import { getContainerErrorPath } from "../../utils/validation.js";
import { startSchemaUpdate } from "../../utils/dynamicSchema.js";

export { normalizeDependsOn } from "../../utils/formHelpers.js";

type FieldProps = {
  fieldSchema: AnyFieldSchema;
  control: Control<FormValues>;
};

function useChildSchema(schema: AnyFieldSchema, rowIndex?: number) {
  return useMemo(() => getChildSchema(schema, rowIndex), [schema, rowIndex]);
}

const ObjectFieldRenderer = memo(function ObjectFieldRenderer({ fieldSchema }: FieldProps) {
  const schema = useChildSchema(fieldSchema);
  return <SchemaRenderer schema={schema} />;
});

function ArrayRow({ fieldSchema, index, remove }: {
  fieldSchema: AnyFieldSchema;
  index: number;
  remove: (index: number) => void;
}) {
  const schema = useChildSchema(fieldSchema, index);
  const { uiConfig } = useFormConfig();
  return (
    <div className="autoforma-array-row">
      <SchemaRenderer schema={schema} />
      {!fieldSchema.readonly && <button type="button" onClick={() => remove(index)}>{uiConfig?.labels?.remove ?? "Remove"}</button>}
    </div>
  );
}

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

type LeafProps = {
  fieldSchema: AnyFieldSchema;
  field: ControllerRenderProps<FormValues>;
  id: string;
  errorId?: string;
};

function LeafInput({ fieldSchema, field, id, errorId }: LeafProps) {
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
  const numeric = type === "number" && (fieldSchema as BaseFieldSchema).valueAsNumber;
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

function NativeField({ fieldSchema, control }: FieldProps) {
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
        <LeafInput fieldSchema={fieldSchema} field={field} id={id} errorId={error ? `${id}-error` : undefined} />
        {error?.message && <span id={`${id}-error`} className="error" role="alert">{error.message}</span>}
      </div>
    )} />
  );
}

const Field = memo(function Field({ fieldSchema, control }: FieldProps) {
  const { uiConfig } = useFormConfig();
  if (fieldSchema.visible === false) return null;
  const CustomRenderer = lookupPath(uiConfig?.renderersByName, fieldSchema.name) ??
    (uiConfig?.renderersByType && Object.hasOwn(uiConfig.renderersByType, fieldSchema.type)
      ? uiConfig.renderersByType[fieldSchema.type] : undefined);
  const Wrapper = uiConfig?.fieldWrapper;
  const content = CustomRenderer
    ? <CustomRenderer control={control} fieldSchema={fieldSchema} />
    : <NativeField fieldSchema={fieldSchema} control={control} />;
  return (
    <ReadonlyContext.Provider value={Boolean(fieldSchema.readonly)}>
      {Wrapper ? <Wrapper control={control} fieldSchema={fieldSchema}>{content}</Wrapper> : content}
    </ReadonlyContext.Provider>
  );
});

type DynamicProps = FieldProps & {
  handler: UpdateFieldSchemaHandler<AnyFieldSchema>;
  inheritedReadonly: boolean;
};

function mergeSchema(base: AnyFieldSchema, patch: Partial<AnyFieldSchema> | undefined, inheritedReadonly: boolean) {
  if (!patch && !inheritedReadonly) return base;
  return {
    ...base,
    ...patch,
    name: base.name,
    type: base.type,
    fields: base.fields,
    layout: base.layout,
    initialValue: base.initialValue,
    required: base.required,
    rules: base.rules,
    valueAsNumber: base.valueAsNumber,
    // A dependent update must not unlock an explicitly read-only ancestor.
    readonly: inheritedReadonly || (patch?.readonly ?? base.readonly ?? false),
  };
}

function DynamicField({ fieldSchema, control, handler, inheritedReadonly }: DynamicProps) {
  const { onSchemaError } = useFormConfig();
  const dependencies = useMemo(() => fieldSchema.dependsOn ?? [], [fieldSchema.dependsOn]);
  const paths = useMemo(
    () => dependencies.map(path => normalizeDependsOn(path, fieldSchema.name)),
    [dependencies, fieldSchema.name],
  );
  const dependencyValues = useWatch({ name: paths, control, disabled: paths.length === 0,
    compute: values => Object.fromEntries(dependencies.map((dependency, index) => [dependency, values[index]])),
  });
  return <DynamicSchemaEffect fieldSchema={fieldSchema} control={control} handler={handler}
    inheritedReadonly={inheritedReadonly} dependencyValues={dependencyValues} onSchemaError={onSchemaError} />;
}

function DynamicSchemaEffect({ fieldSchema, control, handler, inheritedReadonly, dependencyValues, onSchemaError }:
  DynamicProps & { dependencyValues: FormValues; onSchemaError?: (error: unknown, path: string) => void }) {
  const [resolved, setResolved] = useState<{
    source: AnyFieldSchema; handler: typeof handler; values: FormValues; patch?: Partial<AnyFieldSchema>;
  }>();
  useEffect(() => startSchemaUpdate(handler, fieldSchema, dependencyValues,
    patch => setResolved({ source: fieldSchema, handler, values: dependencyValues, patch }),
    error => {
      if (onSchemaError) onSchemaError(error, fieldSchema.name);
      else console.error("[AutoForma] Dynamic schema update failed:", fieldSchema.name, error);
    }), [fieldSchema, handler, dependencyValues, onSchemaError]);

  const patch = resolved?.source === fieldSchema && resolved.handler === handler &&
    equalValues(resolved.values, dependencyValues) ? resolved.patch : undefined;
  const effective = useMemo(() => mergeSchema(fieldSchema, patch, inheritedReadonly),
    [fieldSchema, patch, inheritedReadonly]);
  return <Field fieldSchema={effective} control={control} />;
}

const FieldRenderer = memo(function FieldRenderer({ fieldSchema, inheritedReadonly = false }: FieldRendererProps) {
  const { updateFieldSchema, control } = useFormConfig();
  const handler = lookupPath(updateFieldSchema, fieldSchema.name);
  const effective = useMemo(() => mergeSchema(fieldSchema, undefined, inheritedReadonly),
    [fieldSchema, inheritedReadonly]);
  return handler
    ? <DynamicField fieldSchema={fieldSchema} control={control} handler={handler} inheritedReadonly={inheritedReadonly} />
    : <Field fieldSchema={effective} control={control} />;
});

export default FieldRenderer;
