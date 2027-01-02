import test from "node:test";
import assert from "node:assert/strict";
import {
  generateInitialValues, normalizeFieldPath, normalizeDependsOn,
} from "autoforma-react";
import { equalValues, getValueAtPath, lookupPath } from "../dist/utils/formHelpers.js";
import { runCustomValidation, resolveValidationTargets, flattenErrors } from "../dist/utils/validation.js";

const text = (name, initialValue) => ({ type: "text", name, label: name, initialValue });
const obj = (name, fields, initialValue) => ({ type: "object", name, label: name, fields, initialValue });
const array = (name, fields, initialValue) => ({ type: "array", name, label: name, fields, initialValue });

test("normalizes every array index, including terminal and adjacent indices", () => {
  assert.equal(normalizeFieldPath("orders.0.lines.2.qty"), "orders.lines.qty");
  assert.equal(normalizeFieldPath("items.0"), "items");
  assert.equal(normalizeFieldPath("matrix.0.1.value"), "matrix.value");
});

test("resolves dependencies in the correct row at every nesting level", () => {
  assert.equal(normalizeDependsOn("orders.lines.price", "orders.0.lines.2.qty"), "orders.0.lines.2.price");
  assert.equal(normalizeDependsOn("orders.currency", "orders.0.lines.2.qty"), "orders.0.currency");
  assert.equal(normalizeDependsOn("currency", "orders.0.lines.2.qty"), "currency");
  assert.equal(normalizeDependsOn("orders.3.lines.price", "orders.0.lines.2.qty"), "orders.3.lines.price");
  assert.equal(normalizeDependsOn("orders.lines", "orders.0.lines.2.qty"), "orders.0.lines");
  assert.equal(normalizeDependsOn("orders.other.price", "orders.0.lines.2.qty"), "orders.0.other.price");
  assert.equal(normalizeDependsOn("orders.0.lines.price", "orders.0.lines.2.qty"), "orders.0.lines.2.price");
});

test("honors falsy and null values without mutating caller-owned data", () => {
  const schema = [text("empty", "x"), text("false", true), text("zero", 1), text("null", "x")];
  assert.deepEqual(generateInitialValues(schema, { empty: "", false: false, zero: 0, null: null }),
    { empty: "", false: false, zero: 0, null: null });
});

test("combines recursive object defaults, external values and array row defaults", () => {
  const schema = [
    obj("address", [text("city", "fallback"), obj("details", [text("zip"), text("country", "US")])],
      { city: "Chicago", details: { zip: "60462" } }),
    array("orders", [text("qty", 1), array("lines", [text("price", 0)], [{ id: 3 }])]),
  ];
  const values = { address: { details: { country: "CA" } }, orders: [{ id: 7 }] };
  const result = generateInitialValues(schema, values);
  assert.deepEqual(result, {
    address: { city: "Chicago", details: { zip: "60462", country: "CA" } },
    orders: [{ id: 7, qty: 1, lines: [{ id: 3, price: 0 }] }],
  });
  result.orders[0].lines[0].price = 99;
  assert.deepEqual(values, { address: { details: { country: "CA" } }, orders: [{ id: 7 }] });
});

test("handles dotted names and blocks unsafe field paths", () => {
  assert.deepEqual(generateInitialValues([text("address.city", "Chicago")]), { address: { city: "Chicago" } });
  assert.equal(getValueAtPath({ a: [{ x: 3 }] }, "a.0.x"), 3);
  assert.throws(() => generateInitialValues([text("__proto__.polluted", true)]), /Invalid field path/);
  assert.throws(() => normalizeDependsOn("constructor.x", "x"), /Invalid field path/);
  assert.equal({}.polluted, undefined);
});

test("exact indexed callbacks override normalized callbacks", () => {
  assert.equal(lookupPath({ "items.qty": 1, "items.1.qty": 2 }, "items.1.qty"), 2);
  assert.equal(lookupPath({ "items.qty": 1 }, "items.0.qty"), 1);
  assert.equal(lookupPath({}, "toString"), undefined);
});

test("validates missing fields, arrays themselves, objects and async nested validators", async () => {
  const values = { items: [{ qty: 0 }, {}], empty: [], address: { zip: "x" } };
  const result = await runCustomValidation(values, {
    missing: ({ value }) => value === undefined ? "Required" : undefined,
    empty: ({ value }) => value.length === 0 ? "Add a row" : undefined,
    "empty.qty": () => "Must not run",
    address: ({ value }) => value.zip.length < 5 ? "Invalid address" : undefined,
    "items.qty": async ({ value, values: root }) => {
      assert.equal(root, values);
      return !value ? "Missing quantity" : undefined;
    },
    "items.1.qty": () => "Specific row error",
  });
  assert.deepEqual(result, {
    missing: "Required",
    empty: "Add a row",
    address: "Invalid address",
    "items.0.qty": "Missing quantity",
    "items.1.qty": "Specific row error",
  });
});

test("resolves nested array validation paths without inventing empty rows", () => {
  const values = { a: [{ b: [{ c: 1 }, {}] }, { b: [] }] };
  assert.deepEqual(resolveValidationTargets(values, "a.b.c"), [
    { path: "a.0.b.0.c", value: 1 },
    { path: "a.0.b.1.c", value: undefined },
  ]);
});

test("flattens native RHF error messages without traversing refs", () => {
  const ref = {}; ref.circular = ref;
  assert.deepEqual(flattenErrors({ items: [{ qty: { type: "required", message: "Required", ref } }] }),
    { "items.0.qty": "Required" });
});

test("value comparison supports deeply equal records, arrays and dates", () => {
  assert.equal(equalValues({ a: [1, new Date(0)] }, { a: [1, new Date(0)] }), true);
  assert.equal(equalValues({ a: [1] }, { a: [2] }), false);
});

test("flat path shortcuts preserve missing, inherited, indexed and unsafe path behavior", async () => {
  assert.equal(getValueAtPath(Object.create({ inherited: 1 }), "inherited"), undefined);
  assert.equal(getValueAtPath({ present: 0 }, "present"), 0);
  assert.equal(getValueAtPath(null, "missing"), undefined);
  assert.throws(() => getValueAtPath({}, "__proto__"), /Invalid field path/);
  assert.throws(() => getValueAtPath({}, ""), /Invalid field path/);
  assert.equal(normalizeFieldPath("field"), "field");
  assert.equal(normalizeFieldPath("10"), "");
  assert.equal(lookupPath({ "": "normalized index" }, "10"), "normalized index");
  assert.deepEqual(await runCustomValidation(Object.create({ inherited: 1 }), {
    inherited: ({ value }) => value === undefined ? "Missing" : undefined,
    "10": () => "No synthetic array row",
  }), { inherited: "Missing" });
  assert.deepEqual(await runCustomValidation([{ code: "A" }, { code: "B" }], {
    code: ({ value }) => value === "B" ? "Invalid" : undefined,
    "1": ({ value }) => value.code === "B" ? "Invalid row" : undefined,
  }), { "1": "Invalid row", "1.code": "Invalid" });
});
