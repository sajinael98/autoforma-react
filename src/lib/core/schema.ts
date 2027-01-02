import type { FieldTypeDefinition } from "./plugins.js";
import { CONTAINER_ERROR_KEY } from "../utils/validation.js";
import type { AnyFieldSchema, FormValues, Validator, UiConfig, FieldRules } from "../types/form.types.js";
import { assertSafePath, isLayoutField, lookupPath, generateInitialValues } from "../utils/formHelpers.js";

const NATIVE_LEAVES = new Set([
  "text", "number", "checkbox", "date", "datetime", "time",
  "select", "textarea", "email", "password", "url", "tel",
]);

export type SchemaIssue = { path: string; message: string };

export class SchemaError extends Error {
  readonly issues: readonly SchemaIssue[];
  constructor(issues: readonly SchemaIssue[]) {
    super("[AutoForma] Invalid schema:\n" + issues.map(item => `${item.path}: ${item.message}`).join("\n"));
    this.name = "SchemaError";
    this.issues = issues;
  }
}

export interface CompileSchemaOptions {
  uiConfig?: UiConfig<AnyFieldSchema>;
  layoutTypes?: ReadonlySet<string>;
  fieldTypes?: ReadonlyMap<string, FieldTypeDefinition>;
}

export interface CompiledSchema {
  schema: AnyFieldSchema[];
  validators: Record<string, Validator>;
  /** Normalized data paths, including object and array containers. */
  paths: ReadonlySet<string>;
  containerPaths: ReadonlySet<string>;
}

function isEmpty(value: unknown): boolean {
  return value == null || (typeof value === "string" && value.trim() === "") ||
    (Array.isArray(value) && value.length === 0);
}

function createValidator(field: AnyFieldSchema): Validator | undefined {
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

function validateRules(rules: FieldRules | undefined, report: (message: string) => void): void {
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

/**
 * Validate the schema before rendering. Layouts are transparent in the data model.
 * Field names are relative segments; complex values are represented by nested fields.
 */
export function compileSchema(
  source: readonly AnyFieldSchema[],
  options: CompileSchemaOptions = {},
): CompiledSchema {
  const issues: SchemaIssue[] = [];
  const paths = new Set<string>();
  const renderPaths = new Set<string>();
  const containerPaths = new Set<string>();
  const active = new Set<AnyFieldSchema>();
  const validators: Record<string, Validator> = Object.create(null);

  function walk(fields: readonly AnyFieldSchema[], scope: string, depth: number): AnyFieldSchema[] {
    const names = new Set<string>();
    const result: AnyFieldSchema[] = [];
    for (const candidate of fields) {
      if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
        issues.push({ path: scope || "<root>", message: "Field definition must be an object" });
        continue;
      }
      const path = scope ? `${scope}.${candidate.name}` : String(candidate.name);
      const issueCount = issues.length;
      const report = (message: string) => issues.push({ path, message });
      if (depth > 64 || active.has(candidate)) { report("Cyclic or excessively nested schema"); continue; }
      if (typeof candidate.name !== "string" || !candidate.name.trim() || /[.\[\]]/.test(candidate.name) || /^\d+$/.test(candidate.name)) {
        report("Field name must be a non-empty relative path segment");
        continue;
      }
      if (candidate.name === CONTAINER_ERROR_KEY) { report("Reserved field name"); continue; }
      try { assertSafePath(candidate.name); } catch { report("Unsafe field name"); continue; }
      if (names.has(candidate.name)) report("Duplicate sibling name");
      names.add(candidate.name);
      if (renderPaths.has(path)) report("Duplicate renderer path across layouts");
      renderPaths.add(path);
      if (typeof candidate.type !== "string" || !candidate.type.trim()) { report("Field type is required"); continue; }
      if (typeof candidate.label !== "string") report("Field label must be a string");
      const extension = options.fieldTypes?.get(candidate.type);
      const layout = isLayoutField(candidate) || Boolean(options.layoutTypes?.has(candidate.type));
      const container = candidate.type === "array" || candidate.type === "object";
      if (layout && (container || NATIVE_LEAVES.has(candidate.type))) report("A native data field cannot also be a layout");
      if (!layout && !container && !NATIVE_LEAVES.has(candidate.type) &&
        !lookupPath(options.uiConfig?.renderersByName, path) &&
        !(options.uiConfig?.renderersByType && Object.hasOwn(options.uiConfig.renderersByType, candidate.type) && options.uiConfig.renderersByType[candidate.type])) {
        report(`No renderer registered for "${candidate.type}"`);
      }
      if (candidate.dependsOn !== undefined) {
        if (!Array.isArray(candidate.dependsOn) || candidate.dependsOn.some(dependency => {
          try { assertSafePath(dependency); return /[\[\]]/.test(dependency); } catch { return true; }
        })) report("dependsOn must contain safe dot paths");
      }

      const field: AnyFieldSchema = { ...candidate };
      if (extension) {
        try {
          const extensionIssues = extension.validateSchema?.(candidate);
          for (const message of typeof extensionIssues === "string" ? [extensionIssues] : extensionIssues ?? []) report(message);
          if (!layout && candidate.initialValue === undefined && extension.defaultValue) {
            field.initialValue = extension.defaultValue(candidate);
          }
        } catch (error) {
          report(`Field plugin failed: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      if (layout) field.layout = true;
      if (candidate.type === "number" && candidate.valueAsNumber === undefined) field.valueAsNumber = true;
      if (!layout) {
        if (paths.has(path)) report("Duplicate data path (including transparent layouts)");
        paths.add(path);
        if (container) containerPaths.add(path);
      } else if (candidate.required || candidate.rules || candidate.initialValue !== undefined) {
        report("A layout cannot define value defaults or validation rules");
      }
      if (candidate.type === "select") {
        const choices = candidate.options;
        if (!Array.isArray(choices) || choices.some(item => !item || typeof item.value !== "string" || typeof item.label !== "string")) {
          report("Select options must have string labels and values");
        } else if (new Set(choices.map(item => item.value)).size !== choices.length) {
          report("Duplicate select option values");
        }
      }
      validateRules(candidate.rules, report);
      if (layout || container) {
        if (!Array.isArray(candidate.fields)) report("Container requires a fields array");
        else {
          active.add(candidate);
          field.fields = walk(candidate.fields, layout ? scope : path, depth + 1);
          active.delete(candidate);
        }
      } else if (candidate.fields !== undefined) {
        // Opaque custom data renderers own their child structure.
        if (NATIVE_LEAVES.has(candidate.type)) report("A scalar field cannot contain child fields");
      }
      if (!layout && issues.length === issueCount) {
        const validator = createValidator(field);
        if (extension?.validateValue) {
          validators[path] = chainValidators(validator, args => extension.validateValue!({ ...args, fieldSchema: field }));
        } else if (validator) validators[path] = validator;
      }
      result.push(field);
    }
    return result;
  }

  if (!Array.isArray(source)) throw new SchemaError([{ path: "<root>", message: "Schema must be an array" }]);
  const schema = walk(source, "", 0);
  if (issues.length) throw new SchemaError(issues);
  return { schema, validators, paths, containerPaths };
}

function chainValidators(first?: Validator, second?: Validator): Validator {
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

export function schemaDefaults(compiled: CompiledSchema, values?: FormValues): FormValues {
  // Kept for consumers that want to inspect defaults without mounting a form.
  return generateInitialValues(compiled.schema, values);
}
