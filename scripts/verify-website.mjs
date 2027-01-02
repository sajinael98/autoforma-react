import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve("website/dist");
const mime = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".svg":"image/svg+xml", ".woff2":"font/woff2", ".png":"image/png" };
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    if (!pathname.startsWith("/autoforma-react/")) { response.writeHead(404).end(); return; }
    let file = path.resolve(root, pathname.slice("/autoforma-react/".length));
    if (file !== root && !file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    response.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" });
    response.end(await readFile(file));
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args:["--no-sandbox"] });
  const base = `http://127.0.0.1:${server.address().port}/autoforma-react/`;
  const context = await browser.newContext({ viewport:{width:1440,height:1000}, colorScheme:"light", permissions:["clipboard-read","clipboard-write"] });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const heading = value => page.getByRole("heading", { name:value, exact:true, level:1 });
  const btn = name => page.getByRole("button", { name, exact:true });
  const label = name => page.getByLabel(name, { exact:true });
  async function go(id, title) {
    await page.goto(base + "#/" + id);
    await heading(title).waitFor();
  }
  async function visible(locator) { await locator.waitFor({ state:"visible" }); }
  async function value(locator, expected) { await page.waitForFunction(({expected,selector}) => document.querySelector(selector)?.value === expected, {expected,selector: await locator.evaluate(el => "#" + CSS.escape(el.id))}); }
  await page.goto(base);
  await heading("Build forms. Not boilerplate.").waitFor();
  await btn("Copy install command").click();
  assert.match(await page.evaluate(()=>navigator.clipboard.readText()), /^npm install autoforma-react@/);
  await page.getByRole("link", { name:"Get started →" }).click();
  await heading("Getting started").waitFor();
  await visible(label("Product name"));
  await page.getByRole("button",{name:"Open search"}).click();
  await page.getByRole("searchbox",{name:"Search documentation"}).fill("Mantine");
  await page.getByRole("dialog").getByRole("link",{name:/Mantine integration/}).click();
  await heading("Mantine integration").waitFor();
  await visible(label("Customer name"));
  await label("Customer name").fill("Ruknwise");
  await btn("Submit").click();
  await visible(page.getByText("Saved: Ruknwise",{exact:true}));
  console.log("PASS: home, navigation, search and Mantine renderer");

  const cases = [
    ["product","Basic product form","ProductForm",async()=>{
      await label("Product name").fill("Coffee"); await label("Price").fill("15"); await btn("Submit").click();
      await visible(label("Submitted values")); assert.equal(JSON.parse(await label("Submitted values").innerText()).price,15);
      await btn("Reset preview").click(); assert.equal(await label("Product name").inputValue(),"");
    }],
    ["built-in","Built-in fields","BuiltInFields",async()=>{
      await btn("Submit").click(); await label("Full name").fill("Taylor"); await label("Email").fill("taylor@example.com"); await btn("Submit").click(); await visible(page.getByText("Contact saved",{exact:true}));
    }],
    ["nested","Nested objects and arrays","NestedCollections",async()=>{
      await label("Quantity").fill("3"); await value(label("Total"),"36"); await btn("Add").click();
      assert.equal(await label("Quantity").count(),2); await btn("Remove").nth(1).click(); assert.equal(await label("Quantity").count(),1);
    }],
    ["async","Validation and async rules","AsyncValidation",async()=>{
      await label("Username").fill("taken"); await label("Accept terms").check(); await btn("Submit").click(); await visible(page.getByText("Username is unavailable",{exact:true}));
      await label("Username").fill("available"); await btn("Submit").click(); await visible(page.getByText("Account saved",{exact:true}));
    }],
    ["external-actions","Edit forms and external save","ExternalActions",async()=>{
      await label("Record name").fill("edited"); await visible(page.getByText("Unsaved changes",{exact:true})); await btn("Load another record").click(); await value(label("Record name"),"Second record");
      await btn("Make readonly").click(); assert.equal(await label("Enabled").isDisabled(),true); await btn("Save externally").click(); await visible(page.getByText("Result: submitted",{exact:true}));
    }],
    ["dependent-fields","Dependent fields and dynamic schema","DependentFields",async()=>{
      await label("Country").selectOption("JO"); await label("City in Jordan").selectOption("AMM"); assert.equal(await label("City in Jordan").inputValue(),"AMM"); assert.equal(await page.getByRole("option",{name:"Chicago",exact:true}).count(),0);
    }],
    ["custom-plugin","Custom fields and layouts","CustomPlugin",async()=>{
      await label("Transfer title").fill("Restock"); await label("Warehouse").selectOption("central"); await btn("Save").click(); await visible(page.getByText("Saved: central",{exact:true}));
    }],
    ["context","Direct AutoForm and form context","DirectForm",async()=>{
      await label("Name").fill("Taylor"); await visible(page.getByText("Hello, Taylor!",{exact:true})); await btn("Clear").click(); assert.equal(await label("Name").inputValue(),""); await label("Name").fill("Saji"); await btn("Submit").click(); await visible(label("Submitted values"));
    }],
    ["ui-overrides","Custom renderers and UI configuration","UiOverrides",async()=>{
      await btn("Save customer").click(); await visible(page.getByText("Name is required",{exact:true})); await label("Customer name").fill("Acme"); await btn("Save customer").click(); await visible(label("Submitted values"));
    }],
    ["mantine","Mantine integration","MantineForm",async()=>{ await label("Customer name").fill("Example"); await btn("Submit").click(); await visible(page.getByText("Saved: Example",{exact:true})); }],
  ];
  for (const [id,title,file,action] of cases) {
    await go(id,title);
    const source = (await readFile(`website/src/examples/${file}.tsx`,"utf8")).trim();
    const code = page.locator(".code-block pre").filter({hasText:"export default function"}).last();
    await visible(code);
    assert.equal((await code.innerText()).trim(),source,"Copy source differs from running example: " + id);
    await page.locator(".live-body form, .live-body .autoforma-example").first().waitFor();
    await action();
    console.log("PASS: " + title);
  }
  await go("product","Basic product form");
  const navLinks = await page.locator(".desktop-sidebar .side-nav a").evaluateAll(links => links.map(link => link.getAttribute("href")));
  for (const route of navLinks) {
    await page.goto(base + route);
    await page.locator(`article[data-page="${route.slice(2)}"] h1`).first().waitFor();
    assert.equal(await page.getByRole("heading", {name:"Page not found"}).count(),0);
  }
  await go("product","Basic product form");
  await btn("Copy code").last().click();
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),(await readFile("website/src/examples/ProductForm.tsx","utf8")).trim());
  await go("performance","Performance and quality"); assert.equal(await page.locator("article table").count(),3);
  await page.goto(base+"?path=/docs/guide-getting-started--docs"); await heading("Getting started").waitFor();
  assert.ok(page.url().endsWith("#/getting-started"));
  await page.getByRole("button",{name:"Toggle color scheme"}).click();
  assert.equal(await page.locator("html").getAttribute("data-mantine-color-scheme"),"dark");
  await page.setViewportSize({width:390,height:844});
  await page.goto(base); await heading("Build forms. Not boilerplate.").waitFor();
  await page.getByRole("button",{name:"Open navigation"}).click();
  await page.getByRole("dialog").getByRole("link",{name:"Getting started",exact:true}).click();
  await heading("Getting started").waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,"Mobile horizontal overflow");
  await page.goto(base+"#/nested"); await heading("Nested objects and arrays").waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,"Mobile array documentation overflow");
  assert.deepEqual(errors,[]);
  console.log("PASS: copy, benchmark tables, old links, theme, mobile routing and overflow");
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
