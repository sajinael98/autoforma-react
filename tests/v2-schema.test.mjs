import test from "node:test";
import assert from "node:assert/strict";
import {
  compileSchema, combineValidators, schemaDefaults, SchemaError, createPluginRegistry, definePlugin,
  getChildSchema, generateInitialValues,
} from "autoforma-react";
import { runCustomValidation } from "../dist/utils/validation.js";

const text = (name, extra = {}) => ({ type: "text", name, label: name, ...extra });
const num = (name, extra = {}) => ({ type: "number", name, label: name, ...extra });
const group = (name, fields, extra = {}) => ({ type: "group", name, label: name, fields, ...extra });
const array = (name, fields, extra = {}) => ({ type: "array", name, label: name, fields, ...extra });

test("v2 compiler: layouts are transparent at root and in nested collection rows", () => {
  const schema = compileSchema([
    group("identity", [text("company", { initialValue: "Corevia" })]),
    array("lines", [group("details", [num("quantity", { initialValue: 1 })])],
      { initialValue: [{ id: 7 }] }),
  ]);
  assert.deepEqual([...schema.paths], ["company", "lines", "lines.quantity"]);
  assert.deepEqual(schemaDefaults(schema), { company: "Corevia", lines: [{ id: 7, quantity: 1 }] });
  const row = getChildSchema(schema.schema[1], 2);
  assert.equal(row[0].name, "lines.2.details");
  assert.equal(getChildSchema(row[0])[0].name, "lines.2.quantity");
  assert.equal(schema.schema[1].fields[0].fields[0].valueAsNumber, true);
});

test("v2 compiler: rejects duplicate data paths, unsafe keys, unknown types and invalid rules", () => {
  const malformed = [
    group("a", [text("duplicate")]), group("b", [text("duplicate")]),
    text("__proto__"), { type: "unknown", name: "x", label: "X" },
    num("amount", { rules: { min: 10, max: 2 } }),
    { type: "array", name: "broken", label: "Broken" },
    { type: "select", name: "status", label: "Status", options: [{ label: "A", value: 1 }] },
  ];
  assert.throws(() => compileSchema(malformed), error => {
    assert.ok(error instanceof SchemaError);
    for (const match of ["Duplicate data path", "Unsafe", "No renderer", "min exceeds max", "fields array", "Select options"])
      assert.ok(error.message.includes(match), error.message);
    return true;
  });
});

test("v2 compiler rejects cyclic schemas and render-path collisions across groups", () => {
  const self = group("bad", []); self.fields.push(self);
  assert.throws(() => compileSchema([self]), /Cyclic/);
  assert.throws(() => compileSchema([group("section", [text("section")])]), /Duplicate renderer path/);
});

test("v2 numeric defaults and declarative rules combine without losing exact row overrides", async () => {
  const compiled = compileSchema([
    text("name", { required: "Name required" }),
    array("lines", [num("quantity", { rules: { min: 1 } })], { rules: { minLength: 1 } }),
    { type: "checkbox", name: "active", label: "Active", required: true },
  ]);
  const validators = combineValidators(compiled.validators, {
    "lines.quantity": () => "Normalized",
    "lines.1.quantity": async () => "Specific",
  });
  assert.deepEqual(await runCustomValidation({ name: " ", lines: [], active: false }, validators),
    { name: "Name required", lines: "Minimum length is 1" });
  assert.deepEqual(await runCustomValidation({
    name: "Saji", lines: [{ quantity: 0 }, { quantity: 3 }, { quantity: 5 }, { quantity: "2" }], active: false,
  }, validators), {
    "lines.0.quantity": "Minimum value is 1", "lines.1.quantity": "Specific",
    "lines.2.quantity": "Normalized", "lines.3.quantity": "quantity must be a finite number",
  });
});

test("v2 conditional and regex rules are deterministic and do not mutate regex state", async () => {
  const pattern = /^A/g;
  const compiled = compileSchema([
    text("code", { rules: { pattern, when: ({ values }) => values.enabled === true } }),
  ]);
  assert.deepEqual(await runCustomValidation({ code: "B", enabled: false }, compiled.validators), {});
  assert.deepEqual(await runCustomValidation({ code: "B", enabled: true }, compiled.validators), { code: "Invalid format" });
  assert.deepEqual(await runCustomValidation({ code: "A", enabled: true }, compiled.validators), {});
  assert.deepEqual(await runCustomValidation({ code: "A", enabled: true }, compiled.validators), {});
  assert.equal(pattern.lastIndex, 0);
});

test("v2 plugin registry: deterministic priority, labels, layout declaration and duplicate rejection", () => {
  const first = () => null, second = () => null, local = () => null;
  const plugins = [
    definePlugin({ name: "base", layoutTypes: ["section"], uiConfig: {
      renderersByType: { custom: first }, labels: { add: "Append" },
    }}),
    definePlugin({ name: "theme", uiConfig: {
      renderersByType: { custom: second }, labels: { remove: "Delete" },
    }}),
  ];
  const registry = createPluginRegistry(plugins, { renderersByType: { custom: local } });
  assert.equal(registry.uiConfig.renderersByType.custom, local);
  assert.deepEqual(registry.uiConfig.labels, { add: "Append", remove: "Delete" });
  const compiled = compileSchema([{ type: "section", name: "section", label: "Section", fields: [
    { type: "custom", name: "customer", label: "Customer" },
  ] }], registry);
  assert.equal(compiled.schema[0].layout, true);
  assert.deepEqual([...compiled.paths], ["customer"]);
  assert.throws(() => createPluginRegistry([plugins[0], plugins[0]]), /duplicate plugin/);
});

test("v2 record policy: projection by default and explicit preservation without mutation", () => {
  const schema = [group("main", [text("name")]), {
    type: "object", name: "address", label: "Address", fields: [text("city")],
  }];
  const input = { id: 5, name: "Saji", address: { city: "Chicago", zip: "60462" } };
  assert.deepEqual(generateInitialValues(schema, input), { name: "Saji", address: { city: "Chicago" } });
  const result = generateInitialValues(schema, input, { preserveUnknownValues: true });
  assert.deepEqual(result, input);
  result.address.city = "Orland Park";
  assert.equal(input.address.city, "Chicago");
});

test("v2 field-type plugin provides custom schema checks, defaults, rendering and value validation", async () => {
  const registry = createPluginRegistry([definePlugin({ name:"resources", fieldTypes:[{
    type:"resource",
    renderer:()=>null,
    defaultValue:()=>null,
    validateSchema:field=>field.meta?.collection ? undefined : "A collection is required",
    validateValue:({value})=>value?.id > 0 ? undefined : "Pick a resource",
  }]})]);
  assert.throws(()=>compileSchema([{type:"resource",name:"supplier",label:"Supplier"}],registry), /collection is required/);
  const compiled=compileSchema([{type:"resource",name:"supplier",label:"Supplier",meta:{collection:"suppliers"}}],registry);
  assert.deepEqual(schemaDefaults(compiled),{supplier:null});
  assert.deepEqual(await runCustomValidation({supplier:null},compiled.validators),{supplier:"Pick a resource"});
  assert.deepEqual(await runCustomValidation({supplier:{id:7}},compiled.validators),{});
});
