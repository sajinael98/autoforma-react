import type { BaseSyntheticEvent } from "react";
import type { FieldError, UseFormReturn } from "react-hook-form";
import type { FormGeneratorProps, FormValues, SubmitResult } from "../types/form.types.js";
import {
  assertSafePath, cloneValue, equalValues, getValueAtPath, lookupPath, normalizeFieldPath,
} from "./formHelpers.js";
import { flattenErrors, runCustomValidation, getContainerErrorPath } from "./validation.js";

const CUSTOM_ERROR = "autoforma-validation";
type SubmitMethods = Pick<UseFormReturn<FormValues>, "getFieldState" | "clearErrors" | "setError" | "handleSubmit">;
type SubmitOptions = Pick<FormGeneratorProps, "validate" | "onSubmit" | "onError" | "onSubmitError" | "validationContainers">;
/** Clearing a collection-level engine error must not erase non-engine child errors. */
function clearOwnedError(form: SubmitMethods, path: string): void {
  const error = form.getFieldState(path).error;
  if (error?.type !== CUSTOM_ERROR) return;
  const preserved: Array<[string, FieldError]> = [];
  function visit(node: unknown, name: string): void {
    if (!node || typeof node !== "object") return;
    const field = node as FieldError & Record<string, unknown>;
    if (typeof field.type === "string" && field.type !== CUSTOM_ERROR) {
      preserved.push([name, { type: field.type, message: field.message, types: field.types }]);
    }
    for (const [key, child] of Object.entries(field)) {
      if (["ref", "type", "message", "types"].includes(key)) continue;
      visit(child, `${name}.${key}`);
    }
  }
  visit(error, path);
  form.clearErrors(path);
  for (const [name, child] of preserved) form.setError(name, child);
}

export interface SubmitState {
  validationPaths: string[];
  pending: Promise<SubmitResult> | null;
  generation?: number;
}

export function submitForm(
  form: SubmitMethods,
  options: SubmitOptions,
  state: SubmitState,
  event?: BaseSyntheticEvent,
): Promise<SubmitResult> {
  event?.preventDefault();
  if (state.pending) return state.pending;
  for (const path of state.validationPaths) {
    clearOwnedError(form, path);
  }
  state.validationPaths = [];
  const generation = state.generation ?? 0;
  let result: SubmitResult = { status: "cancelled" };
  const isCurrent = () => (state.generation ?? 0) === generation;
  const execute = form.handleSubmit(async (formValues, submitEvent) => {
    if (!isCurrent()) return;
    if (options.validate) {
      const errors = await runCustomValidation(formValues, options.validate);
      if (!isCurrent()) return;
      const paths = Object.keys(errors);
      if (paths.length) {
        state.validationPaths = paths.map(path => {
          const errorPath = options.validationContainers?.has(normalizeFieldPath(path))
            ? getContainerErrorPath(path) : path;
          form.setError(errorPath, { type: CUSTOM_ERROR, message: errors[path] });
          return errorPath;
        });
        result = { status: "invalid", errors };
        options.onError?.(errors);
        return;
      }
    }
    if (!isCurrent()) return;
    await options.onSubmit(formValues, submitEvent);
    result = { status: "submitted", values: formValues };
  }, errors => {
    if (!isCurrent()) return;
    const flattened = flattenErrors(errors);
    result = { status: "invalid", errors: flattened };
    options.onError?.(flattened);
  });
  const operation = execute(event).then(() => result).catch(error => {
    options.onSubmitError?.(error);
    throw error;
  }).finally(() => {
    state.pending = null;
  });
  state.pending = operation;
  return operation;
}

type ChangeMethods = Pick<UseFormReturn<FormValues>, "getValues" | "setValue" | "setError" | "watch">;
type ChangeOptions = Pick<FormGeneratorProps, "onFieldChange" | "onFieldChangeError">;

export function subscribeFieldChanges(form: ChangeMethods, options: ChangeOptions, isSyncing: () => boolean): { unsubscribe: () => void } {
  const active = new Set<string>();
  let baseline = cloneValue(form.getValues());
  const observed = new Map<string, unknown>();
  function report(error: unknown, path: string) {
    if (options.onFieldChangeError) options.onFieldChangeError(error, path);
    else console.error("[AutoForma] Field-change handler failed:", path, error);
  }
  return form.watch((_values, meta) => {
    const path = meta.name;
    if (!path || isSyncing()) {
      baseline = cloneValue(form.getValues());
      observed.clear();
      return;
    }
    const handler = lookupPath(options.onFieldChange, path);
    if (!handler) return;
    const value = getValueAtPath(form.getValues(), path);
    const previous = observed.has(path) ? observed.get(path) : getValueAtPath(baseline, path);
    if (equalValues(value, previous)) return;
    observed.set(path, cloneValue(value));
    // RHF can emit multiple value notifications for one logical change.
    if (active.has(path)) return;
    active.add(path);
    const setChangedValue: Parameters<typeof handler>[0]["setValue"] = (key, next, config) => {
      assertSafePath(key);
      if (equalValues(form.getValues(key), next)) return;
      if (key !== path && active.has(key)) {
        report(new Error(`Circular field change: ${path} -> ${key}`), path);
        return;
      }
      form.setValue(key, next, { shouldDirty: true, shouldValidate: true, ...config });
    };
    try {
      handler({
        path,
        value,
        setValue: setChangedValue,
        setValues: (entries, config) => {
          for (const [key, next] of Object.entries(entries)) setChangedValue(key, next, config);
        },
        getValues: form.getValues,
        setError: form.setError,
      });
    } catch (error) {
      report(error, path);
    } finally {
      active.delete(path);
    }
  });
}
