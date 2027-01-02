import type { AnyFieldSchema, FormValues } from "../types/form.types.js";

const isIndex = (part: string) => /^\d+$/.test(part);
const unsafeKeys = new Set(["__proto__", "prototype", "constructor"]);
export const pathParts = (path: string) => path.split(".").filter(Boolean);

export function assertSafePath(path: string): void {
  const parts = path.split(".");
  if (parts.some(part => !part || unsafeKeys.has(part))) {
    throw new Error(`[AutoForma] Invalid field path: "${path}"`);
  }
}

export function normalizeFieldPath(path: string): string {
  return pathParts(path).filter(part => !isIndex(part)).join(".");
}

/** Carry indices only along the common ancestor path. Explicit indices are preserved. */
export function normalizeDependsOn(dependency: string, currentPath: string): string {
  assertSafePath(dependency);
  const actual = pathParts(currentPath);
  const parts = pathParts(dependency);
  const result: string[] = [];
  let cursor = 0;
  let shared = true;

  for (let index = 0; index < parts.length; index++) {
    const part = parts[index];
    result.push(part);
    if (!shared) continue;
    if (actual[cursor] !== part) {
      shared = false;
      continue;
    }
    cursor++;
    // A dependency on a collection itself should watch the whole collection.
    if (index === parts.length - 1) continue;
    if (isIndex(parts[index + 1])) continue;
    while (cursor < actual.length && isIndex(actual[cursor])) {
      result.push(actual[cursor++]);
    }
  }
  return result.join(".");
}

export function getValueAtPath(data: unknown, path: string): any {
  assertSafePath(path);
  let current: any = data;
  for (const part of pathParts(path)) {
    if (current == null || !Object.hasOwn(current, part)) return undefined;
    current = current[part];
  }
  return current;
}

function setValueAtPath(target: FormValues, path: string, value: unknown): void {
  assertSafePath(path);
  const parts = pathParts(path);
  let current = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!current[part] || typeof current[part] !== "object") {
      current[part] = isIndex(parts[i + 1]) ? [] : {};
    }
    current = current[part];
  }
  current[parts[parts.length - 1]] = value;
}

function isRecord(value: unknown): value is FormValues {
  return value !== null && typeof value === "object" &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

export function cloneValue<T>(value: T): T {
  if (value instanceof Date) return new Date(value.getTime()) as T;
  if (Array.isArray(value)) return value.map(cloneValue) as T;
  if (isRecord(value)) return Object.fromEntries(
    Object.entries(value).filter(([key]) => !unsafeKeys.has(key))
      .map(([key, item]) => [key, cloneValue(item)]),
  ) as T;
  return value;
}

export function equalValues(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime();
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, i) => equalValues(item, right[i]));
  }
  if (!isRecord(left) || !isRecord(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length &&
    keys.every(key => Object.hasOwn(right, key) && equalValues(left[key], right[key]));
}

export function isLayoutField(field: AnyFieldSchema): boolean {
  return field.type === "group" || field.layout === true;
}

/** Resolve direct children of a container or non-data layout into absolute form paths. */
export function getChildSchema(field: AnyFieldSchema, rowIndex?: number): AnyFieldSchema[] {
  const prefix = isLayoutField(field)
    ? field.name.split(".").slice(0, -1).join(".")
    : rowIndex === undefined ? field.name : `${field.name}.${rowIndex}`;
  return (field.fields ?? []).map(child => ({ ...child, name: prefix ? `${prefix}.${child.name}` : child.name }));
}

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
    if (unsafeKeys.has(key) || value === undefined) continue;
    merged[key] = isRecord(merged[key]) && isRecord(value)
      ? mergeRecords(merged[key], value) : cloneValue(value);
  }
  return merged;
}

export function lookupPath<T>(map: Record<string, T> | undefined, path: string): T | undefined {
  if (!map) return undefined;
  const normalized = normalizeFieldPath(path);
  if (Object.hasOwn(map, path)) return map[path];
  return Object.hasOwn(map, normalized) ? map[normalized] : undefined;
}
