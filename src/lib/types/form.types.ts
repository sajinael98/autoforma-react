import type React from "react";
import type {
  Control,
  SetValueConfig,
  SubmitHandler,
  UseFormGetValues,
  UseFormReturn,
  UseFormSetError,
} from "react-hook-form";

export type BuiltInFieldType =
  | "text" | "number" | "checkbox" | "date" | "datetime" | "time"
  | "textarea" | "email" | "password" | "url" | "tel";

// Form values deliberately support arbitrary business-domain values.
export type FormValues = Record<string, any>;

export type SubmitResult<TValues = FormValues> =
  | { status: "submitted"; values: TValues }
  | { status: "invalid"; errors: Record<string, string> }
  | { status: "cancelled" };

export type FormGeneratorRef = Omit<
  UseFormReturn<FormValues>,
  "handleSubmit"
> & {
  submit: (e?: React.BaseSyntheticEvent) => Promise<SubmitResult>;
};

export interface AnyFieldSchema {
  type: string;
  name: string;
  label: string;
  initialValue?: any;
  /** Layout fields have no value of their own. */
  layout?: boolean;
  description?: string;
  placeholder?: string;
  required?: boolean | string;
  rules?: FieldRules;
  valueAsNumber?: boolean;
  step?: number | "any";
  options?: { label: string; value: string }[];
  visible?: boolean;
  readonly?: boolean;
  dependsOn?: string[];
  meta?: Record<string, any>;
  fields?: AnyFieldSchema[];
}

export interface FieldRules {
  integer?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  messages?: Partial<Record<"min" | "max" | "minLength" | "maxLength" | "pattern" | "required" | "integer", string>>;
  when?: (args: { path: string; values: FormValues }) => boolean;
}

export interface BaseFieldSchema extends AnyFieldSchema {
  type: BuiltInFieldType;
  /** Opt in to number | null instead of the legacy native input string. */
  valueAsNumber?: boolean;
}

export interface SelectFieldSchema extends Omit<BaseFieldSchema, "type"> {
  type: "select";
  options: { label: string; value: string }[];
}

export interface ObjectFieldSchema<TChild extends AnyFieldSchema = FormFieldSchema>
  extends Omit<BaseFieldSchema, "type" | "fields"> {
  type: "object";
  fields: TChild[];
}

export interface ArrayFieldSchema<TChild extends AnyFieldSchema = FormFieldSchema>
  extends Omit<BaseFieldSchema, "type" | "fields"> {
  type: "array";
  fields: TChild[];
}

export interface GroupFieldSchema<TChild extends AnyFieldSchema = FormFieldSchema> extends AnyFieldSchema {
  type: "group";
  fields: TChild[];
}

export type FormFieldSchema =
  | BaseFieldSchema
  | SelectFieldSchema
  | ObjectFieldSchema
  | ArrayFieldSchema
  | GroupFieldSchema;

export type CustomFieldRendererProps<
  TFieldSchema extends AnyFieldSchema = FormFieldSchema,
> = {
  fieldSchema: TFieldSchema;
  control: Control<FormValues>;
};

export type CustomRender<
  TFieldSchema extends AnyFieldSchema = FormFieldSchema,
> = Record<string, React.ComponentType<CustomFieldRendererProps<TFieldSchema>>>;

export type FieldWrapperProps<TFieldSchema extends AnyFieldSchema = FormFieldSchema> =
  CustomFieldRendererProps<TFieldSchema> & { children: React.ReactNode };

export type FormLabels = { submit: string; add: string; remove: string; selectPlaceholder: string };

export type UiConfig<TFieldSchema extends AnyFieldSchema = FormFieldSchema> = {
  renderersByName?: CustomRender<TFieldSchema>;
  renderersByType?: CustomRender<TFieldSchema>;
  fieldWrapper?: React.ComponentType<FieldWrapperProps<TFieldSchema>>;
  labels?: Partial<FormLabels>;
};

export type Validator = (args: {
  path: string;
  value: any;
  values: FormValues;
}) => string | undefined | Promise<string | undefined>;

export type FieldChangeHandler = (helpers: {
  path: string;
  value: any;
  setValue: (key: string, value: any, options?: SetValueConfig) => void;
  setValues: (values: FormValues, options?: SetValueConfig) => void;
  setError: UseFormSetError<FormValues>;
  getValues: UseFormGetValues<FormValues>;
}) => void;

export type UpdateFieldSchemaResult<TFieldSchema extends AnyFieldSchema> =
  TFieldSchema extends unknown
    ? Partial<Omit<TFieldSchema, "type" | "name" | "fields">> & Record<string, any>
    : never;

export type UpdateFieldSchemaHandler<TFieldSchema extends AnyFieldSchema = FormFieldSchema> =
  (args: {
    path: string;
    fieldSchema: Readonly<TFieldSchema>;
    values: FormValues;
    /** Aborted when dependencies change or the field unmounts. */
    signal: AbortSignal;
  }) => UpdateFieldSchemaResult<TFieldSchema> | void |
      Promise<UpdateFieldSchemaResult<TFieldSchema> | void>;

export type FormEngineErrorHandler = (error: unknown, path: string) => void;

export interface FormGeneratorProps<
  TFieldSchema extends AnyFieldSchema = FormFieldSchema,
> {
  schema: TFieldSchema[];
  onSubmit: SubmitHandler<FormValues>;
  values?: FormValues;
  /** Initial values only by default; reset on meaningful external value changes when enabled. */
  valuesMode?: "initial" | "reset";
  /** Preserve unknown properties from external records when explicitly requested. */
  valuesPolicy?: "schema" | "preserve";
  submitButton?: boolean | React.ReactNode;
  /** Use a native form boundary. Leave false inside an existing form. */
  asForm?: boolean;
  readonly?: boolean;
  children?: React.ReactNode;
  uiConfig?: UiConfig<TFieldSchema>;
  validate?: Record<string, Validator>;
  /** Low-level normalized paths for container error isolation; AutoForm supplies this. */
  validationContainers?: ReadonlySet<string>;
  onError?: (errors: Record<string, string>) => void;
  onSubmitError?: (error: unknown) => void;
  onDirty?: (isDirty: boolean) => void;
  onFieldChange?: Record<string, FieldChangeHandler>;
  updateFieldSchema?: Record<string, UpdateFieldSchemaHandler<TFieldSchema>>;
  onSchemaError?: FormEngineErrorHandler;
  onFieldChangeError?: FormEngineErrorHandler;
}
