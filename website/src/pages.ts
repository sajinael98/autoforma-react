import { lazy, type ComponentType } from "react";
import Product from "./examples/ProductForm";
const BuiltIn = lazy(() => import("./examples/BuiltInFields"));
const Nested = lazy(() => import("./examples/NestedCollections"));
const Async = lazy(() => import("./examples/AsyncValidation"));
const External = lazy(() => import("./examples/ExternalActions"));
const Dependent = lazy(() => import("./examples/DependentFields"));
const Plugin = lazy(() => import("./examples/CustomPlugin"));
const Context = lazy(() => import("./examples/DirectForm"));
const Overrides = lazy(() => import("./examples/UiOverrides"));
const Mantine = lazy(() => import("./examples/MantineForm"));
import architecture from "../../ARCHITECTURE.md?raw";
import migration from "../../MIGRATION.md?raw";
import changelog from "../../CHANGELOG.md?raw";
import usage from "../../docs/USAGE.md?raw";

const articles = import.meta.glob<string>("./content/*.md", { eager: true, query: "?raw", import: "default" });
const sources = import.meta.glob<string>("./examples/*.tsx", { eager: true, query: "?raw", import: "default" });

export interface Example {
  component: ComponentType;
  source: string;
}
export interface DocPage {
  id: string;
  title: string;
  body: string;
  description: string;
  example?: Example;
}

function doc(id: string, title: string, description: string, example?: [ComponentType, string], body?: string): DocPage {
  const content = body ?? articles[`./content/${id}.md`];
  if (!content) throw new Error("Missing documentation: " + id);
  return {
    id, title, body: content, description,
    example: example && { component: example[0], source: sources[`./examples/${example[1]}.tsx`].trim() },
  };
}

export const groups = [
  { title: "Start here", pages: [
    doc("introduction", "Introduction", "How AutoForma works and what it provides."),
    doc("getting-started", "Getting started", "Install AutoForma and build your first typed form.", [Product, "ProductForm"]),
    doc("migration", "Upgrade to v2", "Move from the original FormGenerator to AutoForm.", undefined, migration),
  ]},
  { title: "Guides", pages: [
    doc("schema", "Schema & values", "All field types, model paths, initial values and readonly."),
    doc("validation", "Validation & lifecycle", "Declarative rules, async validators and submitting."),
    doc("dependencies", "Dependencies & changes", "Computed fields, dependencies and dynamic schemas."),
    doc("plugins", "Plugins & renderers", "Extend AutoForma for your own design system."),
    doc("usage", "Complete usage guide", "Complete examples in one reference.", undefined, usage),
  ]},
  { title: "API reference", pages: [
    doc("field-schema", "Field schema", "Field options and validation rules."),
    doc("form-api", "Form & factory", "AutoForm, createAutoForma, props and typed ref."),
    doc("ui-api", "UI configuration & plugins", "Control renderers, field wrappers and plugin precedence."),
    doc("utilities", "Utilities & hooks", "Schema compilation, form state, paths, and exported hooks."),
  ]},
  { title: "Examples", pages: [
    doc("examples", "Gallery", "Explore and run every example."),
    doc("product", "Basic product form", "A typed form with validation and a JSON submit result.", [Product, "ProductForm"]),
    doc("built-in", "Built-in fields", "Explore scalar types and layout groups.", [BuiltIn, "BuiltInFields"]),
    doc("nested", "Nested objects & arrays", "A purchase order with editable items and totals.", [Nested, "NestedCollections"]),
    doc("async", "Validation & async rules", "Check account availability and validate acceptance.", [Async, "AsyncValidation"]),
    doc("external-actions", "Edit & external save", "Load records and save from an external toolbar.", [External, "ExternalActions"]),
    doc("dependent-fields", "Dependent fields", "Fetch dynamic options and reset dependent values.", [Dependent, "DependentFields"]),
    doc("custom-plugin", "Custom fields & layouts", "Register custom resource selectors and section layouts.", [Plugin, "CustomPlugin"]),
    doc("context", "Direct form & context", "Share the form context across descendants.", [Context, "DirectForm"]),
    doc("ui-overrides", "Custom UI overrides", "Override inputs, wrappers and button labels.", [Overrides, "UiOverrides"]),
    doc("mantine", "Mantine integration", "Bind a Mantine TextInput through a plugin.", [Mantine, "MantineForm"]),
  ]},
  { title: "Project", pages: [
    doc("performance", "Performance", "Reproducible measurements and limitations."),
    doc("architecture", "Architecture", "Understand the engine internals.", undefined, architecture),
    doc("changelog", "Changelog", "Release history and changes.", undefined, changelog),
  ]},
];
export const pages = groups.flatMap(group => group.pages);
export const examples = groups.find(group => group.title === "Examples")!.pages.filter(page => page.example);
export const byId = Object.fromEntries(pages.map(page => [page.id, page]));
export const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
