import type { BaseSyntheticEvent } from "react";
import type { FieldError, UseFormReturn } from "react-hook-form";
import type { FormGeneratorProps, FormValues, SubmitResult } from "../types/form.types.js";
import {
  normalizeFieldPath,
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

