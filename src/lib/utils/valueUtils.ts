import type { FormValues } from "../types/form.types.js";
import { isSafeKey } from "./fieldPaths.js";

export function isRecord(value: unknown): value is FormValues {
  return value !== null && typeof value === "object" &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

export function cloneValue<T>(value: T): T {
  if (value instanceof Date) return new Date(value.getTime()) as T;
  if (Array.isArray(value)) return value.map(cloneValue) as T;
  if (isRecord(value)) return Object.fromEntries(
    Object.entries(value).filter(([key]) => isSafeKey(key))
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

