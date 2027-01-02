import type { ComponentType } from "react";
import type { AnyFieldSchema, UiConfig, CustomFieldRendererProps, Validator } from "../types/form.types.js";

export interface FieldTypeDefinition {
  type: string;
  kind?: "data" | "layout";
  renderer?: ComponentType<CustomFieldRendererProps<AnyFieldSchema>>;
  /** Pure schema-time default, used only if initialValue is absent. */
  defaultValue?: (field: Readonly<AnyFieldSchema>) => unknown;
  validateSchema?: (field: Readonly<AnyFieldSchema>) => string | string[] | undefined;
  validateValue?: (args: Parameters<Validator>[0] & { fieldSchema: Readonly<AnyFieldSchema> }) =>
    ReturnType<Validator>;
}

export interface AutoFormaPlugin {
  /** Unique identifier in one form's plugin list. */
  name: string;
  uiConfig?: UiConfig<AnyFieldSchema>;
  /** Custom types whose children share their parent's data scope. */
  layoutTypes?: readonly string[];
  fieldTypes?: readonly FieldTypeDefinition[];
}

export function definePlugin(plugin: AutoFormaPlugin): AutoFormaPlugin {
  return plugin;
}

export interface PluginRegistry {
  uiConfig: UiConfig<AnyFieldSchema>;
  layoutTypes: ReadonlySet<string>;
  fieldTypes: ReadonlyMap<string, FieldTypeDefinition>;
}

export function mergeUiConfig(
  base: UiConfig<AnyFieldSchema> = {},
  next: UiConfig<AnyFieldSchema> = {},
): UiConfig<AnyFieldSchema> {
  return {
    renderersByName: { ...base.renderersByName, ...next.renderersByName },
    renderersByType: { ...base.renderersByType, ...next.renderersByType },
    fieldWrapper: next.fieldWrapper ?? base.fieldWrapper,
    labels: { ...base.labels, ...next.labels },
  };
}

/** Ordered composition; later plugins win, then form-local UI configuration wins. */
export function createPluginRegistry(
  plugins: readonly AutoFormaPlugin[] = [],
  overrides?: UiConfig<AnyFieldSchema>,
): PluginRegistry {
  const names = new Set<string>();
  const layoutTypes = new Set<string>();
  const fieldTypes = new Map<string, FieldTypeDefinition>();
  let uiConfig: UiConfig<AnyFieldSchema> = {};
  for (const plugin of plugins) {
    if (typeof plugin.name !== "string" || !plugin.name.trim() || names.has(plugin.name)) {
      throw new Error(`[AutoForma] Invalid or duplicate plugin name: "${plugin.name}"`);
    }
    names.add(plugin.name);
    for (const type of plugin.layoutTypes ?? []) layoutTypes.add(type);
    for (const definition of plugin.fieldTypes ?? []) {
      if (typeof definition.type !== "string" || !definition.type.trim()) {
        throw new Error(`[AutoForma] Invalid field type in plugin "${plugin.name}"`);
      }
      fieldTypes.set(definition.type, definition);
      if (definition.kind === "layout") layoutTypes.add(definition.type);
      else if (definition.kind === "data") layoutTypes.delete(definition.type);
      if (definition.renderer) uiConfig = mergeUiConfig(uiConfig, {
        renderersByType: { [definition.type]: definition.renderer },
      });
    }
    uiConfig = mergeUiConfig(uiConfig, plugin.uiConfig);
  }
  return { uiConfig: mergeUiConfig(uiConfig, overrides), layoutTypes, fieldTypes };
}
