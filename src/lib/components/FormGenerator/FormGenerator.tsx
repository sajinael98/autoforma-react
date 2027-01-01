import { useEffect, forwardRef, useImperativeHandle } from "react";
import type { ReactElement, RefAttributes } from "react";
import { FormProvider, useForm } from "react-hook-form";
import type {
  AnyFieldSchema,
  FormFieldSchema,
  FormGeneratorProps,
  FormGeneratorRef,
  FormValues,
} from "../../types/form.types";
import {
  generateInitialValues,
  normalizeFieldPath,
} from "../../utils/formHelpers";
import SchemaRenderer from "../SchemaRenderer";
import { FormConfigProvider } from "./FormConfigContext";

function getValue(path: string, data: FormValues) {
  const isNumberString = (str: string) => /^\d+$/.test(str);
  const parts = path.split(".");

  let current = data;

  for (const part of parts) {
    if (current == null) return undefined;

    const key = isNumberString(part) ? Number(part) : part;
    current = current[key];
  }

  return current;
}

export function runCustomValidation(
  values: any,
  validateSchema: Record<string, any>,
  currentPath = "",
  errors: Record<string, string> = {},
  rootValues?: any,
): Record<string, string> {
  const mainValues = rootValues ?? values;

  if (Array.isArray(values)) {
    values.forEach((item, index) => {
      runCustomValidation(
        item,
        validateSchema,
        `${currentPath}.${index}`,
        errors,
        mainValues,
      );
    });
  } else if (values && typeof values === "object") {
    Object.keys(values).forEach((key) => {
      const nextPath = currentPath ? `${currentPath}.${key}` : key;

      runCustomValidation(
        values[key],
        validateSchema,
        nextPath,
        errors,
        mainValues,
      );
    });
  } else {
    const normalizedPath = normalizeFieldPath(currentPath);
    const validator = validateSchema[normalizedPath];

    if (validator) {
      const errorMessage = validator({
        value: values,
        values: mainValues,
      });

      if (errorMessage) {
        errors[currentPath] = errorMessage;
      }
    }
  }

  return errors;
}

const FormGeneratorBase = forwardRef<
  FormGeneratorRef,
  FormGeneratorProps
>((props, ref) => {
  const {
    schema,
    onSubmit,
    values,
    submitButton = true,
    onFieldChange,
    uiConfig,
    updateFieldSchema,
    validate,
    onError,
    onDirty,
  } = props;

  const form = useForm({
    defaultValues: generateInitialValues(schema, values),
  });

  const submit = form.handleSubmit((formValues: FormValues) => {
    if (validate) {
      const validationErrors = runCustomValidation(
        formValues,
        validate,
        "",
        {},
      );

      const errorPaths = Object.keys(validationErrors);

      if (errorPaths.length > 0) {
        errorPaths.forEach((path) => {
          form.setError(path as any, {
            type: "custom",
            message: validationErrors[path],
          });
        });

        onError?.(validationErrors);
        return;
      }
    }

    onSubmit(formValues);
  });

  useImperativeHandle(
    ref,
    () => ({
      ...form,
      submit,
    }),
    [form, submit],
  );

  useEffect(() => {
    if (!onFieldChange) return;

    const subscription = form.watch((formValues, meta) => {
      const path = meta.name as string;
      if (!path) return;

      const value = getValue(path, formValues);
      const normalizedPath = normalizeFieldPath(path);
      const handler = onFieldChange[normalizedPath];

      if (!handler) return;

      handler({
        path,
        value,
        setValue: (key, value) => {
          if (Object.is(form.getValues(key), value)) return;

          form.setValue(key, value, {
            shouldDirty: true,
            shouldValidate: true,
          });
        },
        getValues: form.getValues,
        setError: form.setError,
      });
    });

    return () => subscription.unsubscribe();
  }, [onFieldChange, form]);

  useEffect(() => {
    if (!onDirty) return;

    onDirty(form.formState.isDirty);
  }, [form.formState.isDirty, onDirty]);

  return (
    <FormProvider {...form}>
      <FormConfigProvider value={{ uiConfig, updateFieldSchema }}>
        <SchemaRenderer schema={schema} />

        {typeof submitButton === "boolean" && submitButton && (
          <button onClick={submit}>Submit</button>
        )}
      </FormConfigProvider>
    </FormProvider>
  );
});

type GenericFormGenerator = <
  TFieldSchema extends AnyFieldSchema = FormFieldSchema,
>(
  props: FormGeneratorProps<TFieldSchema> &
    RefAttributes<FormGeneratorRef>
) => ReactElement | null;

const FormGenerator =
  FormGeneratorBase as unknown as GenericFormGenerator;

export default FormGenerator;