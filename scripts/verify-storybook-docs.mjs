import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const examples = [
  {
    "id": "examples-basic-product-form--docs",
    "title": "Basic product form",
    "file": "ProductForm"
  },
  {
    "id": "examples-built-in-fields--docs",
    "title": "Built-in fields",
    "file": "BuiltInFields"
  },
  {
    "id": "examples-nested-objects-and-arrays--docs",
    "title": "Nested objects and arrays",
    "file": "NestedCollections"
  },
  {
    "id": "examples-validation-and-async-rules--docs",
    "title": "Validation and async rules",
    "file": "AsyncValidation"
  },
  {
    "id": "examples-edit-forms-and-external-save--docs",
    "title": "Edit forms and external save",
    "file": "ExternalActions"
  },
  {
    "id": "examples-dependent-fields-and-dynamic-schema--docs",
    "title": "Dependent fields and dynamic schema",
    "file": "DependentFields"
  },
  {
    "id": "examples-custom-fields-and-layouts--docs",
    "title": "Custom fields and layouts",
    "file": "CustomPlugin"
  },
  {
    "id": "examples-direct-autoform-and-form-context--docs",
    "title": "Direct AutoForm and form context",
    "file": "DirectForm"
  },
  {
    "id": "examples-custom-renderers-and-ui-configuration--docs",
    "title": "Custom renderers and UI configuration",
    "file": "UiOverrides"
  }
];
const root = path.resolve("storybook-static");
const index = JSON.parse(await readFile(path.join(root, "index.json"), "utf8"));
for (const { id } of examples) assert.equal(index.entries[id]?.type, "docs", "Missing example docs: " + id);
assert.equal(index.entries["examples-overview--docs"]?.type, "docs");
assert.equal(index.entries["guide-getting-started--docs"]?.type, "docs");
assert.equal(index.entries["performance-benchmarks--docs"]?.type, "docs");
assert.ok(!Object.values(index.entries).some(entry => entry.title.startsWith("Legacy")), "Legacy examples leaked into public docs");

const usage = await readFile("docs/USAGE.md", "utf8");
for (const { file } of examples) {
  const source = (await readFile("src/stories/V2/examples/" + file + ".tsx", "utf8"))
    .replaceAll('"../../../lib"', '"autoforma-react"').trim();
  assert.ok(usage.includes(source), "Usage guide source drift: " + file);
}

const mime = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    let file = path.resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    const data = await readFile(file);
    res.writeHead(200, { "Content-Type": mime[path.extname(file)] ?? "application/octet-stream" });
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage();
  const base = "http://127.0.0.1:" + server.address().port;
  await page.goto(base + "/iframe.html?id=performance-benchmarks--docs&viewMode=docs");
  await page.getByRole("heading", { name: "Performance and quality", exact: true }).waitFor({ timeout: 20000 });
  await page.getByRole("link", { name: "Raw benchmark observations", exact: true }).waitFor({ timeout: 20000 });
  for (const name of ["Large-form comparison", "Nested array benchmark", "React profiling diagnostic"]) {
    await page.getByRole("table", { name, exact: true }).waitFor({ state: "visible", timeout: 20000 });
  }
  console.log("Verified performance docs and comparison tables");
  for (const { id, title } of examples) {
    await page.goto(base + "/iframe.html?id=" + id + "&viewMode=docs");
    await page.getByRole("heading", { name: title, exact: true }).waitFor({ timeout: 20000 });
    const code = page.locator("pre").filter({ hasText: "autoforma-react" }).filter({ hasText: "export default function" }).first();
    await code.waitFor({ state: "visible", timeout: 20000 });
    assert.ok((await code.innerText()).includes("autoforma-react"), "Missing full public import: " + title);
    if (id === "examples-basic-product-form--docs") {
      await page.getByLabel("Product name").fill("Coffee");
      await page.getByLabel("Price").fill("15");
      await page.getByRole("button", { name: "Submit", exact: true }).click();
      const submitted = page.getByLabel("Submitted values");
      await submitted.waitFor({ state: "visible" });
      assert.equal(JSON.parse(await submitted.innerText()).price, 15);
    }
    console.log("Verified docs:", title);
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
