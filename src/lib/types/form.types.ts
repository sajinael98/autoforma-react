import type React from "react";
import type {
  Control,
  SubmitHandler,
  UseFormGetValues,
  UseFormReturn,
  UseFormSetError,
} from "react-hook-form";

export type BuiltInFieldType =
  | "text"
  | "number"
  | "checkbox"
  | "date"
  | "datetime"
  | "time";

export type FormValues = Record<string, any>;

export type FormGeneratorRef = Omit<
  UseFormReturn<FormValues>,
  "handleSubmit"
> & {
  submit: (e?: React.BaseSyntheticEvent<object, any, any>) => Promise<void>;
};

export interface AnyFieldSchema {
  type: string;
  name: string;
  label: string;
  initialValue?: any;
  visible?: boolean;
  readonly?: boolean;
  dependsOn?: string[];
  meta?: Record<string, any>;
}

export interface BaseFieldSchema extends AnyFieldSchema {
  type: BuiltInFieldType;
}

export interface SelectFieldSchema extends Omit<BaseFieldSchema, "type"> {
  type: "select";
  options: { label: string; value: string }[];
}

export interface ObjectFieldSchema extends Omit<BaseFieldSchema, "type"> {
  type: "object";
  fields: FormFieldSchema[];
}

export interface ArrayFieldSchema extends Omit<BaseFieldSchema, "type"> {
  type: "array";
  fields: FormFieldSchema[];
}

export type FormFieldSchema =
  | BaseFieldSchema
  | SelectFieldSchema
  | ObjectFieldSchema
  | ArrayFieldSchema;

export type CustomFieldRendererProps<
  TFieldSchema extends AnyFieldSchema = FormFieldSchema,
> = {
  fieldSchema: TFieldSchema;
  control: Control<FormValues>;
};

export type CustomRender<
  TFieldSchema extends AnyFieldSchema = FormFieldSchema,
> = Record<
  string,
  React.ComponentType<CustomFieldRendererProps<TFieldSchema>>
>;

export type UiConfig<
  TFieldSchema extends AnyFieldSchema = FormFieldSchema,
> = {
  renderersByName?: CustomRender<TFieldSchema>;
  renderersByType?: CustomRender<TFieldSchema>;
};

type UpdateFieldSchemaResult<TFieldSchema extends AnyFieldSchema> =
  TFieldSchema extends unknown
    ? Partial<Omit<TFieldSchema, "type" | "name" | "fields">> &
        Record<string, any>
    : never;

export interface FormGeneratorProps<
  TFieldSchema extends AnyFieldSchema = FormFieldSchema,
> {
  schema: TFieldSchema[];
  onSubmit: SubmitHandler<FormValues>;
  values?: FormValues;
  submitButton?: boolean | React.ReactNode;
  uiConfig?: UiConfig<TFieldSchema>;
  validate?: Record<
    string,
    (args: { value: any; values: FormValues }) => string | undefined
  >;
  onError?: (errors: Record<string, string>) => void;
  onDirty?: (isDirty: boolean) => void;
  onFieldChange?: Record<
    string,
    (helpers: {
      path: string;
      value: any;
      setValue: (key: string, value: any) => void;
      setError: UseFormSetError<FormValues>;
      getValues: UseFormGetValues<FormValues>;
    }) => void
  >;
  updateFieldSchema?: {
    [key: string]: (args: {
      path: string;
      fieldSchema: Readonly<TFieldSchema>;
      values: FormValues;
    }) =>
      | UpdateFieldSchemaResult<TFieldSchema>
      | Promise<UpdateFieldSchemaResult<TFieldSchema>>;
  };
}