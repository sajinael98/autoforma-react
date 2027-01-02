import type { AnyFieldSchema, FormValues } from "../types/form.types.js";

const isIndex = (part: string) => /^\d+$/.test(part);
const unsafeKeys = new Set(["__proto__", "prototype", "constructor"]);
export const isSafeKey = (key: string): boolean => !unsafeKeys.has(key);
export const pathParts = (path: string) => path.split(".").filter(Boolean);

export function assertSafePath(path: string): void {
  const invalid = path.includes(".")
    ? path.split(".").some(part => !part || unsafeKeys.has(part))
    : !path || unsafeKeys.has(path);
  if (invalid) {
    throw new Error(`[AutoForma] Invalid field path: "${path}"`);
  }
}

export function normalizeFieldPath(path: string): string {
  if (!path.includes(".")) return isIndex(path) ? "" : path;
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
  // Most forms have flat fields; avoid splitting and walking a single segment.
  if (!path.includes(".")) {
    return data != null && Object.hasOwn(data, path) ? (data as FormValues)[path] : undefined;
  }
  let current: any = data;
  for (const part of pathParts(path)) {
    if (current == null || !Object.hasOwn(current, part)) return undefined;
    current = current[part];
  }
  return current;
}

export function setValueAtPath(target: FormValues, path: string, value: unknown): void {
  assertSafePath(path);
  if (!path.includes(".")) {
    target[path] = value;
    return;
  }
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

export function lookupPath<T>(map: Record<string, T> | undefined, path: string): T | undefined {
  if (!map) return undefined;
  // Exact matches are common and do not need path normalization.
  if (Object.hasOwn(map, path)) return map[path];
  const normalized = normalizeFieldPath(path);
  return Object.hasOwn(map, normalized) ? map[normalized] : undefined;
}
