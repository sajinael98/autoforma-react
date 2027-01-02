import { forwardRef, useMemo, type ReactElement, type RefAttributes } from "react";
import type { FieldValues } from "react-hook-form";
import type { AnyFieldSchema, FormGeneratorProps, FormGeneratorRef, UiConfig } from "../types/form.types.js";
import FormGenerator from "../components/FormGenerator/FormGenerator.js";
import { useRuntimeContext } from "../components/FormGenerator/FormConfigContext.js";
import { createPluginRegistry, type AutoFormaPlugin } from "./plugins.js";
import { compileSchema, combineValidators } from "./schema.js";
import type { DynamicFormProps, TypedFormProps, TypedFormRef, TypedSchema, TypedValidators, TypedFieldChanges } from "./typed.js";

const AutoFormBase = forwardRef<FormGeneratorRef, DynamicFormProps>(
  function AutoFormBase({ schema, plugins, uiConfig, validate, asForm = true, ...props }, ref) {
    // Registry, schema and rule compilation are cached per immutable input identity.
    const registry = useMemo(() => createPluginRegistry(plugins, uiConfig as UiConfig<AnyFieldSchema>),
      [plugins, uiConfig]);
    const compiled = useMemo(() => compileSchema(schema, registry), [schema, registry]);
    const validators = useMemo(() => combineValidators(compiled.validators, validate as FormGeneratorProps["validate"]),
      [compiled, validate]);
    return <FormGenerator<AnyFieldSchema> {...props as FormGeneratorProps<AnyFieldSchema>}
      ref={ref} asForm={asForm} schema={compiled.schema} uiConfig={registry.uiConfig} validate={validators} validationContainers={compiled.containerPaths} />;
  },
);

/** Model-driven form API. The legacy FormGenerator remains a low-level adapter. */
export const AutoForm = AutoFormBase as unknown as <
  T extends FieldValues = FieldValues, Custom extends AnyFieldSchema = never,
>(props: TypedFormProps<T, Custom> & RefAttributes<TypedFormRef<T>>) => ReactElement | null;

export function useAutoFormContext<T extends FieldValues = FieldValues>(): TypedFormRef<T> {
  // All views share the same single RHF instance. Model typing is erased only here.
  return useRuntimeContext() as unknown as TypedFormRef<T>;
}

/**
 * Bind a data model, optional custom schema types, and shared plugins once.
 * All forms created from this factory reuse these independent extension contracts.
 */
export function createAutoForma<T extends FieldValues, Custom extends AnyFieldSchema = never>(
  options: { plugins?: readonly AutoFormaPlugin[] } = {},
) {
  const sharedPlugins = options.plugins ? [...options.plugins] : [];
  const Form = forwardRef<TypedFormRef<T>, TypedFormProps<T, Custom>>(function TypedAutoForm(props, ref) {
    const plugins = useMemo(() => [...sharedPlugins, ...(props.plugins ?? [])], [props.plugins]);
    return <AutoForm<T, Custom> {...props} ref={ref} plugins={plugins} />;
  });
  return {
    Form,
    defineSchema: (schema: TypedSchema<T, Custom>): TypedSchema<T, Custom> => schema,
    defineValidators: (validators: TypedValidators<T>): TypedValidators<T> => validators,
    defineFieldChanges: (changes: TypedFieldChanges<T>): TypedFieldChanges<T> => changes,
    useFormContext: useAutoFormContext<T>,
  };
}
