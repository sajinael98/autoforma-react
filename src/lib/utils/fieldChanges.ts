import type { UseFormReturn } from "react-hook-form";
import type { FormGeneratorProps, FormValues } from "../types/form.types.js";
import { assertSafePath, cloneValue, equalValues, getValueAtPath, lookupPath } from "./formHelpers.js";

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
