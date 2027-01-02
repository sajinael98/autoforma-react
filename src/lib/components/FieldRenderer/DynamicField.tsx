import { useEffect, useMemo, useState } from "react";
import { useWatch } from "react-hook-form";
import type { AnyFieldSchema, FormValues, UpdateFieldSchemaHandler } from "../../types/form.types.js";
import { useFormConfig } from "../FormGenerator/FormConfigContext.js";
import { equalValues, normalizeDependsOn } from "../../utils/formHelpers.js";
import { startSchemaUpdate } from "../../utils/dynamicSchema.js";
import { ResolvedField } from "./ResolvedField.js";
import type { FieldProps } from "./types.js";

type DynamicProps = FieldProps & {
  handler: UpdateFieldSchemaHandler<AnyFieldSchema>;
  inheritedReadonly: boolean;
};

export function mergeSchema(base: AnyFieldSchema, patch: Partial<AnyFieldSchema> | undefined, inheritedReadonly: boolean) {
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

export function DynamicField({ fieldSchema, control, handler, inheritedReadonly }: DynamicProps) {
  const { onSchemaError } = useFormConfig();
  const dependencies = useMemo(() => fieldSchema.dependsOn ?? [], [fieldSchema.dependsOn]);
  const paths = useMemo(
    () => dependencies.map(path => normalizeDependsOn(path, fieldSchema.name)),
    [dependencies, fieldSchema.name],
  );
  const dependencyValues = useWatch({ name: paths, control, disabled: paths.length === 0,
    compute: values => Object.fromEntries(dependencies.map((dependency, index) => [dependency, values[index]])),
  });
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
  return <ResolvedField fieldSchema={effective} control={control} />;
}

