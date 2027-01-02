import type { FormValues, Validator } from "../types/form.types.js";
import { assertSafePath, lookupPath, pathParts } from "./formHelpers.js";

export const CONTAINER_ERROR_KEY = "__autoformaError";
export function getContainerErrorPath(path: string): string {
  assertSafePath(path);
  return `${path}.${CONTAINER_ERROR_KEY}`;
}

type Target = { path: string; value: unknown };

/** Expand an implicit array path into every existing row; validate missing scalar paths too. */
export function resolveValidationTargets(values: FormValues, rulePath: string): Target[] {
  assertSafePath(rulePath);
  if (!rulePath.includes(".") && !/^\d+$/.test(rulePath) && !Array.isArray(values)) {
    return [{ path: rulePath, value: values != null && Object.hasOwn(values, rulePath) ? values[rulePath] : undefined }];
  }
  const parts = pathParts(rulePath);
  const result: Target[] = [];
  function visit(value: unknown, index: number, path: string[]): void {
    if (index === parts.length) {
      result.push({ path: path.join("."), value });
      return;
    }
    const part = parts[index];
    if (Array.isArray(value) && !/^\d+$/.test(part)) {
      value.forEach((row, rowIndex) => visit(row, index, [...path, String(rowIndex)]));
      return;
    }
    // Explicit array indices identify existing rows, not missing synthetic rows.
    if (/^\d+$/.test(part) && (!Array.isArray(value) || !Object.hasOwn(value, part))) return;
    const next = value != null && Object.hasOwn(value, part)
      ? (value as FormValues)[part] : undefined;
    visit(next, index + 1, [...path, part]);
  }
  visit(values, 0, []);
  return result;
}

export async function runCustomValidation(
  values: FormValues,
  validators: Record<string, Validator>,
): Promise<Record<string, string>> {
  const targets = new Map<string, Target>();
  for (const rule of Object.keys(validators)) {
    for (const target of resolveValidationTargets(values, rule)) targets.set(target.path, target);
  }
  const errors: Record<string, string> = {};
  // Sequential execution preserves predictable validation ordering.
  for (const { path, value } of targets.values()) {
    const validate = lookupPath(validators, path);
    const outcome = validate?.({ path, value, values });
    const message = outcome && typeof outcome !== "string" ? await outcome : outcome;
    if (message) errors[path] = message;
  }
  return errors;
}

export function flattenErrors(errors: unknown, prefix = ""): Record<string, string> {
  const result: Record<string, string> = {};
  if (!errors || typeof errors !== "object") return result;
  const node = errors as Record<string, unknown>;
  if (prefix && typeof node.message === "string") result[prefix] = node.message;
  for (const [name, child] of Object.entries(node)) {
    if (["ref", "message", "type", "types"].includes(name) && typeof node.type === "string") continue;
    if (child && typeof child === "object") {
      Object.assign(result, flattenErrors(child, prefix ? `${prefix}.${name}` : name));
    }
  }
  return result;
}
