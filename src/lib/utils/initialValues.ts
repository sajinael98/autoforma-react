import type { AnyFieldSchema, FormValues } from "../types/form.types.js";
import { getValueAtPath, setValueAtPath, isLayoutField, isSafeKey } from "./fieldPaths.js";
import { cloneValue, isRecord } from "./valueUtils.js";

export type InitialValuesOptions = { preserveUnknownValues?: boolean };

function* dataFields(schema: readonly AnyFieldSchema[]): Generator<AnyFieldSchema> {
  for (const field of schema) {
    if (isLayoutField(field)) yield* dataFields(field.fields ?? []);
    else yield field;
  }
}

export function generateInitialValues(
  schema: readonly AnyFieldSchema[],
  values: FormValues | undefined = {},
  options: InitialValuesOptions = {},
): FormValues {
  const initialValues: FormValues = options.preserveUnknownValues && isRecord(values)
    ? cloneValue(values) : {};
  for (const field of dataFields(schema)) {
    const external = getValueAtPath(values, field.name);
    let value: unknown;
    if (field.type === "object" && Array.isArray(field.fields)) {
      const defaults = isRecord(field.initialValue) ? field.initialValue : {};
      value = generateInitialValues(field.fields, mergeRecords(defaults, isRecord(external) ? external : {}), options);
    } else if (field.type === "array" && Array.isArray(field.fields)) {
      const rows = Array.isArray(external) ? external
        : Array.isArray(field.initialValue) ? field.initialValue : [];
      value = rows.map(row => {
        if (!isRecord(row)) return cloneValue(row);
        // Preserve row metadata such as server-side IDs while filling schema defaults.
        return generateInitialValues(field.fields!, row, { preserveUnknownValues: true });
      });
    } else {
      value = cloneValue(external !== undefined ? external : field.initialValue);
    }
    setValueAtPath(initialValues, field.name, value);
  }
  return initialValues;
}

function mergeRecords(defaults: FormValues, external: FormValues): FormValues {
  const merged = cloneValue(defaults);
  for (const [key, value] of Object.entries(external)) {
    if (!isSafeKey(key) || value === undefined) continue;
    merged[key] = isRecord(merged[key]) && isRecord(value)
      ? mergeRecords(merged[key], value) : cloneValue(value);
  }
  return merged;
}

