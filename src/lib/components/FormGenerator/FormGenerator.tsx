import { useCallback, useEffect, forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import type { ReactElement, RefAttributes, BaseSyntheticEvent } from "react";
import { FormProvider, useForm, useFormState, type Control } from "react-hook-form";
import type {
  AnyFieldSchema, FormFieldSchema, FormGeneratorProps, FormGeneratorRef, FormValues,
} from "../../types/form.types.js";
import { cloneValue, equalValues, generateInitialValues } from "../../utils/formHelpers.js";
import { submitForm, type SubmitState } from "../../utils/submission.js";
import { subscribeFieldChanges } from "../../utils/fieldChanges.js";
import SchemaRenderer from "../SchemaRenderer/SchemaRenderer.js";
import {
  FormConfigProvider, ReadonlyContext, RuntimeContext, type FormConfigContextType,
} from "./FormConfigContext.js";

export { runCustomValidation } from "../../utils/validation.js";

// Keep dirty-state subscriptions outside the rendering root.
function DirtyObserver({ control, onDirty }: {
  control: Control<FormValues>; onDirty: (dirty: boolean) => void;
}) {
  const { isDirty } = useFormState({ control });
  useEffect(() => { onDirty(isDirty); }, [isDirty, onDirty]);
  return null;
}

function SubmitButton({ control, asForm, label, submit }: {
  control: Control<FormValues>; asForm: boolean; label: string;
  submit: (event: BaseSyntheticEvent) => void;
}) {
  const { isSubmitting } = useFormState({ control });
  return <button type={asForm ? "submit" : "button"} disabled={isSubmitting}
    onClick={asForm ? undefined : submit}>{label}</button>;
}

const FormGeneratorBase = forwardRef<FormGeneratorRef, FormGeneratorProps<AnyFieldSchema>>(
  function FormGeneratorBase(props, ref) {
    const {
      schema, onSubmit, values, valuesMode = "initial", valuesPolicy = "schema", submitButton = true,
      asForm = false, readonly = false, children,
      onFieldChange, onFieldChangeError, uiConfig, updateFieldSchema,
      onSchemaError, validate, validationContainers, onError, onDirty, onSubmitError,
    } = props;

    const defaults = useMemo(() => generateInitialValues(schema, values, { preserveUnknownValues: valuesPolicy === "preserve" }), [schema, values, valuesPolicy]);
    const form = useForm<FormValues>({ defaultValues: defaults });
    const { reset, getFieldState, clearErrors, setError, handleSubmit, getValues, setValue, watch, control } = form;
    const previousDefaults = useRef(defaults);
    const syncing = useRef(false);
    const submitState = useRef<SubmitState>({ validationPaths: [], pending: null, generation: 0 });

    const resetForm = useCallback<FormGeneratorRef["reset"]>((next, options) => {
      submitState.current.generation = (submitState.current.generation ?? 0) + 1;
      submitState.current.validationPaths = [];
      syncing.current = true;
      try { reset(next, options); }
      finally { syncing.current = false; }
    }, [reset]);

    useEffect(() => {
      if (valuesMode !== "reset" || values === undefined || equalValues(previousDefaults.current, defaults)) return;
      previousDefaults.current = cloneValue(defaults);
      resetForm(defaults);
    }, [defaults, resetForm, values, valuesMode]);

    const submit = useCallback((event?: BaseSyntheticEvent) =>
      submitForm({ clearErrors, getFieldState, handleSubmit, setError },
        { onError, onSubmit, onSubmitError, validate, validationContainers }, submitState.current, event),
      [clearErrors, getFieldState, handleSubmit, onError, onSubmit, onSubmitError, setError, validate, validationContainers]);

    const runtime = useMemo<FormGeneratorRef>(
      () => ({ ...form, reset: resetForm, get formState() { return form.formState; }, submit }),
      [form, resetForm, submit],
    );
    useImperativeHandle(ref, () => runtime, [runtime]);

    useEffect(() => {
      if (!onFieldChange) return;
      const subscription = subscribeFieldChanges({ getValues, setError, setValue, watch },
        { onFieldChange, onFieldChangeError }, () => syncing.current);
      return () => subscription.unsubscribe();
    }, [getValues, onFieldChange, onFieldChangeError, setError, setValue, watch]);

    const config = useMemo<FormConfigContextType>(
      () => ({ uiConfig, updateFieldSchema, onSchemaError, control, getFieldState }),
      [uiConfig, updateFieldSchema, onSchemaError, control, getFieldState],
    );
    const submitFromUI = useCallback((event: BaseSyntheticEvent) => {
      void submit(event).catch(error => {
        if (!onSubmitError) console.error("[AutoForma] Submit failed:", error);
      });
    }, [submit, onSubmitError]);

    const content = (
      <>
        {onDirty && <DirtyObserver control={control} onDirty={onDirty} />}
        <SchemaRenderer schema={schema} />
        {children}
        {submitButton === true
          ? <SubmitButton control={control} asForm={asForm}
              label={uiConfig?.labels?.submit ?? "Submit"} submit={submitFromUI} />
          : submitButton}
      </>
    );
    return (
      <FormProvider {...form}>
        <RuntimeContext.Provider value={runtime}>
          <FormConfigProvider value={config}>
            <ReadonlyContext.Provider value={readonly}>
              {asForm ? <form noValidate onSubmit={submitFromUI}>{content}</form> : content}
            </ReadonlyContext.Provider>
          </FormConfigProvider>
        </RuntimeContext.Provider>
      </FormProvider>
    );
  },
);

type GenericFormGenerator = <TFieldSchema extends AnyFieldSchema = FormFieldSchema>(
  props: FormGeneratorProps<TFieldSchema> & RefAttributes<FormGeneratorRef>,
) => ReactElement | null;

export default FormGeneratorBase as unknown as GenericFormGenerator;
