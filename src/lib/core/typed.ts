import type React from "react";
import type {
  Control, DefaultValues, FieldPath, FieldPathValue, FieldValues, SubmitHandler, UseFormReturn,
  UseFormGetValues, UseFormSetValue, UseFormSetError, SetValueConfig,
} from "react-hook-form";
import type {
  AnyFieldSchema, BuiltInFieldType, FormFieldSchema, FormGeneratorProps, FormValues,
  FormLabels, FieldRules, SubmitResult,
} from "../types/form.types.js";
import type { AutoFormaPlugin } from "./plugins.js";

type StringKey<T> = Extract<keyof T, string>;
type Defined<T> = NonNullable<T>;
type InputBase<Key extends string, Value> = Omit<AnyFieldSchema,
  "name" | "type" | "initialValue" | "fields" | "options" | "layout" | "valueAsNumber" | "rules"
> & { name: Key; initialValue?: Value; layout?: false; rules?: FieldRules };

type BuiltinFor<Key extends string, Value, Custom extends AnyFieldSchema> =
  [Defined<Value>] extends [never] ? never :
  Defined<Value> extends readonly (infer Row)[]
    ? Row extends FieldValues ? InputBase<Key, DeepInput<Value>> & {
        type: "array"; fields: TypedSchema<Row, Custom>;
      } : never
    : Defined<Value> extends number
      ? InputBase<Key, Value> & { type: "number"; valueAsNumber?: true }
      : Defined<Value> extends boolean
        ? InputBase<Key, Value> & { type: "checkbox" }
        : Defined<Value> extends string
          ? InputBase<Key, Value> & (
              | { type: Exclude<BuiltInFieldType, "number" | "checkbox"> }
              | { type: "select"; options: { label: string; value: Defined<Value> }[] }
            )
          : Defined<Value> extends FieldValues
            ? InputBase<Key, DeepInput<Value>> & { type: "object"; fields: TypedSchema<Defined<Value>, Custom> }
            : never;

type DeepInput<T> = T extends Date ? T : T extends readonly (infer Item)[]
  ? DeepInput<Item>[] : T extends object ? { [K in keyof T]?: DeepInput<T[K]> } : T;

type CustomFor<Key extends string, Value, Custom extends AnyFieldSchema> =
  Custom extends { layout: true } ? never : Custom extends AnyFieldSchema
    ? Omit<Custom, "name" | "initialValue" | "layout"> & { name: Key; initialValue?: Value; layout?: false }
    : never;

// Distribute over layout variants without narrowing the child schema's custom union.
type CustomLayoutFor<T extends FieldValues, Variant extends AnyFieldSchema, AllCustom extends AnyFieldSchema> =
  Variant extends { layout: true } ? Omit<Variant, "fields" | "initialValue" | "rules" | "required"> & {
    fields: TypedSchema<T, AllCustom>; initialValue?: never; required?: never; rules?: never;
  } : never;

type LayoutFor<T extends FieldValues, Custom extends AnyFieldSchema> =
  | (Omit<AnyFieldSchema, "type" | "initialValue" | "fields" | "layout" | "rules" | "required"> & {
      type: "group"; fields: TypedSchema<T, Custom>; layout?: true;
      initialValue?: never; required?: never; rules?: never;
    })
  | CustomLayoutFor<T, Custom, Custom>;

/**
 * A schema's field names and built-in types follow the form model.
 * Children use relative model keys; layout groups keep the parent model scope.
 * Open, index-signature models can use arbitrary schema definitions.
 */
export type TypedSchema<T extends FieldValues, Custom extends AnyFieldSchema = never> =
  string extends keyof T ? AnyFieldSchema[] :
  Array<{
    [Key in StringKey<T>]-?: BuiltinFor<Key, T[Key], Custom> | CustomFor<Key, T[Key], Custom>
  }[StringKey<T>] | LayoutFor<T, Custom>>;

type NormalizePath<Path extends string> = Path extends `${infer Head}.${infer Tail}`
  ? Head extends `${number}` ? NormalizePath<Tail> :
      NormalizePath<Tail> extends "" ? Head : `${Head}.${NormalizePath<Tail>}`
  : Path extends `${number}` ? "" : Path;

export type RulePath<T extends FieldValues> = FieldPath<T> | NormalizePath<FieldPath<T>>;
type ActualPath<T extends FieldValues, Path extends string, Candidate = FieldPath<T>> =
  Candidate extends string ? Path extends Candidate | NormalizePath<Candidate> ? Candidate : never : never;
type RuleValue<T extends FieldValues, Path extends string> =
  FieldPathValue<T, Extract<ActualPath<T, Path>, FieldPath<T>>> | undefined;

export type TypedValidators<T extends FieldValues> = {
  [Path in RulePath<T>]?: (args: {
    path: FieldPath<T>;
    value: RuleValue<T, Path>;
    values: T;
  }) => string | undefined | Promise<string | undefined>;
};

export type TypedFieldChanges<T extends FieldValues> = {
  [Path in RulePath<T>]?: (args: {
    path: FieldPath<T>;
    value: RuleValue<T, Path>;
    getValues: UseFormGetValues<T>;
    setValue: UseFormSetValue<T>;
    setValues: (values: { [Key in FieldPath<T>]?: FieldPathValue<T, Key> }, options?: SetValueConfig) => void;
    setError: UseFormSetError<T>;
  }) => void;
};

export type TypedFormRef<T extends FieldValues> = Omit<UseFormReturn<T>, "handleSubmit"> & {
  submit: (event?: React.BaseSyntheticEvent) => Promise<SubmitResult<T>>;
};

type RenderSchema<Custom extends AnyFieldSchema> = FormFieldSchema | Custom;
type FieldByType<Schema, Type extends string> =
  Schema extends AnyFieldSchema ? Type extends Schema["type"] ? Schema & { type: Type } : never : never;

export type TypedRendererProps<T extends FieldValues, Schema extends AnyFieldSchema = AnyFieldSchema> = {
  fieldSchema: Schema;
  control: Control<T>;
};

type Renderer<T extends FieldValues, Schema extends AnyFieldSchema> =
  React.ComponentType<TypedRendererProps<T, Schema>>;

export type TypedUiConfig<T extends FieldValues, Custom extends AnyFieldSchema = never> = {
  renderersByName?: Record<string, Renderer<T, RenderSchema<Custom>>>;
  renderersByType?: {
    [Type in RenderSchema<Custom>["type"]]?: Renderer<T, FieldByType<RenderSchema<Custom>, Type>>;
  };
  fieldWrapper?: React.ComponentType<TypedRendererProps<T, RenderSchema<Custom>> & { children: React.ReactNode }>;
  labels?: Partial<FormLabels>;
};

export type TypedFormProps<T extends FieldValues, Custom extends AnyFieldSchema = never> =
  Omit<FormGeneratorProps<AnyFieldSchema>,
    "schema" | "values" | "onSubmit" | "validate" | "onFieldChange" | "uiConfig" | "validationContainers"
  > & {
    schema: TypedSchema<T, Custom>;
    values?: DefaultValues<T>;
    onSubmit: SubmitHandler<T>;
    validate?: TypedValidators<T>;
    onFieldChange?: TypedFieldChanges<T>;
    uiConfig?: TypedUiConfig<T, Custom>;
    plugins?: readonly AutoFormaPlugin[];
  };

// A typed alias for callers that explicitly want to keep dynamic data models.
export type DynamicFormProps = TypedFormProps<FormValues, AnyFieldSchema>;
