import type { FieldTypeDefinition } from "./plugins.js";
import { CONTAINER_ERROR_KEY } from "../utils/validation.js";
import type { AnyFieldSchema, FormValues, Validator, UiConfig } from "../types/form.types.js";
import { assertSafePath, isLayoutField, lookupPath, generateInitialValues } from "../utils/formHelpers.js";

import { chainValidators, createFieldValidator, validateFieldRules } from "./fieldRules.js";
export { combineValidators } from "./fieldRules.js";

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

type ReportIssue = (message: string) => void;

function validateDependencies(candidate: AnyFieldSchema, report: ReportIssue): void {
  if (candidate.dependsOn !== undefined) {
    if (!Array.isArray(candidate.dependsOn) || candidate.dependsOn.some(dependency => {
      try { assertSafePath(dependency); return /[\[\]]/.test(dependency); } catch { return true; }
    })) report("dependsOn must contain safe dot paths");
  }
}

function applyExtension(
  candidate: AnyFieldSchema, field: AnyFieldSchema, extension: FieldTypeDefinition | undefined,
  layout: boolean, report: ReportIssue,
): void {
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
}

function validateSelectOptions(candidate: AnyFieldSchema, report: ReportIssue): void {
  if (candidate.type === "select") {
    const choices = candidate.options;
    if (!Array.isArray(choices) || choices.some(item => !item || typeof item.value !== "string" || typeof item.label !== "string")) {
      report("Select options must have string labels and values");
    } else if (new Set(choices.map(item => item.value)).size !== choices.length) {
      report("Duplicate select option values");
    }
  }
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
      validateDependencies(candidate, report);

      const field: AnyFieldSchema = { ...candidate };
      applyExtension(candidate, field, extension, layout, report);
      if (layout) field.layout = true;
      if (candidate.type === "number" && candidate.valueAsNumber === undefined) field.valueAsNumber = true;
      if (!layout) {
        if (paths.has(path)) report("Duplicate data path (including transparent layouts)");
        paths.add(path);
        if (container) containerPaths.add(path);
      } else if (candidate.required || candidate.rules || candidate.initialValue !== undefined) {
        report("A layout cannot define value defaults or validation rules");
      }
      validateSelectOptions(candidate, report);
      validateFieldRules(candidate.rules, report);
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
        const validator = createFieldValidator(field);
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

export function schemaDefaults(compiled: CompiledSchema, values?: FormValues): FormValues {
  // Kept for consumers that want to inspect defaults without mounting a form.
  return generateInitialValues(compiled.schema, values);
}
