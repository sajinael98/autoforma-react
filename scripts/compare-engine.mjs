import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Compare two built distributions on one runtime, without browser rendering.
const roots = process.argv.slice(2).map(folder => resolve(folder));
if (roots.length !== 2) {
  throw new Error("Usage: node scripts/compare-engine.mjs <baseline-dist> <candidate-dist>");
}

async function loadEngine(root) {
  return {
    ...await import(pathToFileURL(root + "/core/schema.js")),
    ...await import(pathToFileURL(root + "/utils/formHelpers.js")),
    ...await import(pathToFileURL(root + "/utils/validation.js")),
  };
}

const engines = await Promise.all(roots.map(loadEngine));
const numberField = name => ({
  type: "number", name, label: name, initialValue: 1, rules: { min: 0 },
});
const flatSchema = Array.from({ length: 1000 }, (_, index) => numberField("f" + index));
const flatValues = Object.fromEntries(flatSchema.map(field => [field.name, 2]));
const nestedSchema = [{
  type: "array", name: "lines", label: "Lines",
  fields: Array.from({ length: 8 }, (_, index) => numberField("n" + index)),
}];
const nestedInput = { lines: Array.from({ length: 1000 }, (_, id) => ({ id, n0: 1 })) };

const prepared = engines.map(engine => {
  const flat = engine.compileSchema(flatSchema);
  const nested = engine.compileSchema(nestedSchema);
  return {
    flat,
    flatValidators: engine.combineValidators(flat.validators),
    nested,
    nestedValues: engine.generateInitialValues(nested.schema, nestedInput),
    nestedValidators: engine.combineValidators(nested.validators),
  };
});

const tasks = {
  "compile 1000": (engine, data) => engine.compileSchema(flatSchema),
  "initialize 1000 flat": (engine, data) => engine.generateInitialValues(data.flat.schema, flatValues),
  "validate 1000 flat": (engine, data) => engine.runCustomValidation(flatValues, data.flatValidators),
  "initialize 1000x8": (engine, data) => engine.generateInitialValues(data.nested.schema, nestedInput),
  "validate 1000x8": (engine, data) => engine.runCustomValidation(data.nestedValues, data.nestedValidators),
};

const run = (task, index) => task(engines[index], prepared[index]);

function median(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

async function compare(task) {
  for (let round = 0; round < 15; round++) {
    await run(task, 0);
    await run(task, 1);
  }
  const samples = [[], []];

  // Alternate order to reduce warm-up and scheduling bias.
  for (let round = 0; round < 25; round++) {
    const order = round % 2 === 0 ? [0, 1] : [1, 0];
    for (const index of order) {
      const start = performance.now();
      for (let iteration = 0; iteration < 5; iteration++) await run(task, index);
      samples[index].push((performance.now() - start) / 5);
    }
  }

  const [baselineMs, candidateMs] = samples.map(median);
  return { baselineMs, candidateMs, deltaPercent: (candidateMs / baselineMs - 1) * 100 };
}

assert.deepEqual(prepared[0].flat.schema, prepared[1].flat.schema);
assert.deepEqual(prepared[0].nestedValues, prepared[1].nestedValues);
const results = {};
for (const [name, task] of Object.entries(tasks)) {
  // Compiler output includes validator functions; compare the compiled schema instead.
  if (name !== "compile 1000") assert.deepEqual(await run(task, 0), await run(task, 1));
  results[name] = await compare(task);
}
console.log(JSON.stringify({ node: process.version, results }, null, 2));
