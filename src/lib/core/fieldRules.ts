import type { AnyFieldSchema, FieldRules, Validator } from "../types/form.types.js";
import { assertSafePath, lookupPath } from "../utils/formHelpers.js";

function isEmpty(value: unknown): boolean {
  return value == null || (typeof value === "string" && value.trim() === "") ||
    (Array.isArray(value) && value.length === 0);
}

export function createFieldValidator(field: AnyFieldSchema): Validator | undefined {
  const rules = field.rules;
  const checksType = field.type === "number" || field.type === "checkbox";
  if (!field.required && !rules && !checksType) return undefined;
  const pattern = rules?.pattern && new RegExp(rules.pattern.source, rules.pattern.flags.replace(/[gy]/g, ""));
  return ({ path, value, values }) => {
    if (rules?.when && !rules.when({ path, values })) return;
    const messages = rules?.messages;
    if (field.required && isEmpty(value)) {
      return typeof field.required === "string" ? field.required : messages?.required ?? `${field.label || path} is required`;
    }
    if (value == null || (typeof value === "string" && value.trim() === "")) return;
    if (field.type === "number" && field.valueAsNumber !== false &&
      (typeof value !== "number" || !Number.isFinite(value))) {
      return `${field.label || path} must be a finite number`;
    }
    if (field.type === "checkbox" && typeof value !== "boolean") {
      return `${field.label || path} must be a boolean`;
    }
    if (rules?.integer && !Number.isInteger(value)) return messages?.integer ?? "Enter a whole number";
    if (rules?.min !== undefined && (typeof value !== "number" || value < rules.min)) {
      return messages?.min ?? `Minimum value is ${rules.min}`;
    }
    if (rules?.max !== undefined && (typeof value !== "number" || value > rules.max)) {
      return messages?.max ?? `Maximum value is ${rules.max}`;
    }
    if (rules?.minLength !== undefined && (!(typeof value === "string" || Array.isArray(value)) || value.length < rules.minLength)) {
      return messages?.minLength ?? `Minimum length is ${rules.minLength}`;
    }
    if (rules?.maxLength !== undefined && (!(typeof value === "string" || Array.isArray(value)) || value.length > rules.maxLength)) {
      return messages?.maxLength ?? `Maximum length is ${rules.maxLength}`;
    }
    if (pattern && (typeof value !== "string" || !pattern.test(value))) {
      return messages?.pattern ?? "Invalid format";
    }
  };
}

export function validateFieldRules(rules: FieldRules | undefined, report: (message: string) => void): void {
  if (!rules) return;
  if (typeof rules !== "object" || Array.isArray(rules)) { report("rules must be an object"); return; }
  for (const key of ["min", "max", "minLength", "maxLength"] as const) {
    const value = rules[key];
    if (value === undefined) continue;
    if (!Number.isFinite(value) || (key.endsWith("Length") && (!Number.isInteger(value) || value < 0))) {
      report(`Invalid rule: ${key}`);
    }
  }
  if (rules.min !== undefined && rules.max !== undefined && rules.min > rules.max) report("min exceeds max");
  if (rules.minLength !== undefined && rules.maxLength !== undefined && rules.minLength > rules.maxLength) report("minLength exceeds maxLength");
  if (rules.pattern !== undefined && !(rules.pattern instanceof RegExp)) report("pattern must be a RegExp");
  if (rules.when !== undefined && typeof rules.when !== "function") report("when must be a function");
}

export function chainValidators(first?: Validator, second?: Validator): Validator {
  return args => {
    const result = first?.(args);
    if (result && typeof result !== "string") return result.then(error => error || second?.(args));
    return result || second?.(args);
  };
}

/** Exact user rules override normalized user rules, while declarative rules always run first. */
export function combineValidators(
  compiled: Record<string, Validator>,
  custom: Record<string, Validator> = {},
): Record<string, Validator> {
  const result: Record<string, Validator> = Object.create(null);
  for (const name of new Set([...Object.keys(compiled), ...Object.keys(custom)])) {
    assertSafePath(name);
    const first = lookupPath(compiled, name);
    const second = lookupPath(custom, name);
    result[name] = chainValidators(first, second);
  }
  return result;
}

