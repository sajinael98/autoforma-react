import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium, firefox, webkit } from "playwright";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  root: resolve("."),
  resolve: { alias: { "autoforma-react": resolve("dist/auto-forma.js") } },
  server: { host: "127.0.0.1", port: 0 },
});
await server.listen();
const browserName = process.env.BROWSER || "chromium";
const browserType = { chromium, firefox, webkit }[browserName];
if (!browserType) throw new Error("Unknown BROWSER: " + browserName);
const executablePath = browserName === "chromium" ? process.env.CHROMIUM_PATH || undefined : undefined;
let browser;
const results = [];
const pageErrors = [];

try {
  browser = await browserType.launch({ executablePath, headless: true, ...(browserName === "chromium" ? {args: ["--no-sandbox"]} : {}) });
  console.log("Testing", browserName, browser.version());
  const page = await browser.newPage();
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tests/browser-fixture.html`);
  await page.waitForFunction(() => window.ready);
  async function scenario(name, action) {
    await action();
    results.push(name);
    console.log("PASS:", name);
  }

  await scenario("dynamic nested arrays resolve the same row and survive removal", async () => {
    await page.evaluate(() => {
      window.schema = [{ type:"array", name:"orders", label:"Orders", fields:[
        { type:"array", name:"lines", label:"Lines", fields:[
          { type:"text", name:"price", label:"Price", initialValue:"" },
          { type:"text", name:"qty", label:"Quantity", dependsOn:["orders.lines.price"] },
        ]},
      ]}];
      renderForm({
        schema,
        values:{orders:[{lines:[{price:"A"},{price:"B"}]}]},
        updateFieldSchema: {"orders.lines.qty": ({values}) => ({label:"Price: "+values["orders.lines.price"]})}
      }, "nested");
    });
    await page.getByLabel("Price: A").waitFor();
    await page.getByLabel("Price: B").waitFor();
    await page.getByRole("button", { name:"Remove", exact:true }).first().click();
    await page.getByLabel("Price: B").waitFor();
    assert.equal(await page.locator('input[name="orders.0.lines.0.price"]').inputValue(), "B");
    assert.equal(await page.getByLabel("Price: A").count(), 0);
  });

  await scenario("native array rows preserve scalar DOM identity and current paths after reindexing", async () => {
    await page.evaluate(() => {
      window.rowChanges = [];
      renderV2({
        schema: [{ type: "array", name: "rows", label: "Rows", fields: [
          { type: "text", name: "code", label: "Code", required: true },
          { type: "number", name: "quantity", label: "Quantity" },
          { type: "checkbox", name: "active", label: "Active" },
        ] }],
        values: { rows: [
          { id: 1, code: "first", quantity: 1, active: false },
          { id: 2, code: "second", quantity: 2, active: true },
          { id: 3, code: "third", quantity: 3, active: false },
        ] },
        onFieldChange: { "rows.code": ({ path, value }) => rowChanges.push([path, value]) },
      }, "native-row-identity");
    });
    await page.locator('input[name="rows.2.code"]').waitFor();
    await page.evaluate(() => {
      window.survivingInput = document.querySelector('input[name="rows.1.code"]');
      formRef.current.setError("rows.1.code", { type: "server", message: "Second row error" });
    });
    await page.getByText("Second row error", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Remove", exact: true }).first().click();
    await page.waitForFunction(() => document.querySelector('input[name="rows.0.code"]')?.value === "second");
    assert.equal(await page.evaluate(() => survivingInput === document.querySelector('input[name="rows.0.code"]')), true);
    assert.equal(await page.locator('input[name="rows.0.quantity"]').inputValue(), "2");
    assert.equal(await page.locator('input[name="rows.0.active"]').isChecked(), true);
    assert.equal(await page.evaluate(() => formRef.current.getFieldState("rows.0.code").error?.message), "Second row error");
    await page.locator('input[name="rows.0.code"]').fill("edited");
    assert.deepEqual(await page.evaluate(() => formRef.current.getValues().rows), [
      { id: 2, code: "edited", quantity: 2, active: true },
      { id: 3, code: "third", quantity: 3, active: false },
    ]);
    assert.deepEqual(await page.evaluate(() => rowChanges.at(-1)), ["rows.0.code", "edited"]);
  });

  await scenario("async schema update discards stale response and reports failures", async () => {
    await page.evaluate(() => {
      window.aborted = 0; window.failed = [];
      renderForm({
        schema:[{type:"text",name:"source",label:"Source",initialValue:""},
          {type:"text",name:"result",label:"Result",dependsOn:["source"]}],
        updateFieldSchema:{result: async ({values, signal}) => {
          signal.addEventListener("abort",()=>window.aborted++);
          const value=values.source;
          await new Promise(r=>setTimeout(r,value==="old"?180:20));
          if(value==="fail") throw new Error("network");
          return {label:"Result "+value};
        }},
        onSchemaError:(error,path)=>window.failed.push([error.message,path]),
      }, "async");
    });
    await page.getByLabel("Source").fill("old");
    await page.waitForTimeout(30);
    await page.getByLabel("Source").fill("new");
    await page.getByLabel("Result new").waitFor();
    await page.waitForTimeout(220);
    assert.equal(await page.getByLabel("Result old").count(),0);
    assert.ok(await page.evaluate(()=>aborted)>0);
    await page.getByLabel("Source").fill("fail");
    await page.waitForFunction(()=>failed.length===1);
    assert.deepEqual(await page.evaluate(()=>failed[0]),["network","result"]);
  });

  await scenario("readonly inheritance keeps values and reacts to changed schema props", async () => {
    await page.evaluate(() => {
      window.readonlySchema=[{type:"object",name:"details",label:"Details",readonly:true,fields:[
        {type:"text",name:"name",label:"Name",initialValue:"Saji"},
        {type:"checkbox",name:"active",label:"Active",initialValue:true},
        {type:"select",name:"status",label:"Status",initialValue:"a",options:[{label:"A",value:"a"}]},
        {type:"array",name:"items",label:"Items",initialValue:[{}],fields:[{type:"number",name:"qty",label:"Qty",initialValue:1}]},
      ]}];
      window.saved=[];
      renderForm({schema:readonlySchema,onSubmit:v=>saved.push(v)}, "readonly");
    });
    await page.getByLabel("Name", {exact:true}).waitFor();
    assert.equal(await page.getByLabel("Name",{exact:true}).getAttribute("readonly"),"");
    assert.ok(await page.getByLabel("Active").isDisabled());
    assert.ok(await page.getByLabel("Status").isDisabled());
    assert.equal(await page.getByRole("button",{name:"Add",exact:true}).count(),0);
    await page.getByRole("button",{name:"Submit",exact:true}).click();
    await page.waitForFunction(()=>saved.length===1);
    assert.deepEqual(await page.evaluate(()=>saved[0].details),{name:"Saji",active:true,status:"a",items:[{qty:1}]});
    await page.evaluate(()=>renderForm({schema:[{...readonlySchema[0],readonly:false}],onSubmit:v=>saved.push(v)}, "readonly"));
    await page.waitForFunction(()=>!document.querySelector('input[name="details.name"]').readOnly);
    assert.ok(await page.getByRole("button",{name:"Add",exact:true}).isVisible());
  });

  await scenario("custom renderers work by type, normalized name and exact indexed name", async () => {
    await page.evaluate(() => {
      const marker = text => ({fieldSchema})=>h("span",{"data-testid":fieldSchema.name},text);
      renderForm({schema:[{type:"array",name:"rows",label:"Rows",
        initialValue:[{},{}],fields:[{type:"custom",name:"id",label:"ID"}]},
        {type:"custom",name:"other",label:"Other"}],
        uiConfig:{renderersByName:{"rows.id":marker("normalized"),"rows.1.id":marker("indexed")},
          renderersByType:{custom:marker("type")}}},"renderers");
    });
    await page.getByTestId("rows.0.id").waitFor();
    assert.equal(await page.getByTestId("rows.0.id").textContent(),"normalized");
    assert.equal(await page.getByTestId("rows.1.id").textContent(),"indexed");
    assert.equal(await page.getByTestId("other").textContent(),"type");
  });

  await scenario("external reset is explicit, preserves equal drafts and tracks dirty state", async () => {
    await page.evaluate(() => {
      window.syncSchema=[{type:"text",name:"name",label:"Name"}];window.dirty=[];
      window.syncProps={schema:syncSchema,values:{name:"first"},valuesMode:"reset",onDirty:value=>dirty.push(value)};
      renderForm(syncProps,"sync");
    });
    await page.getByLabel("Name").fill("edited");
    await page.waitForFunction(()=>dirty.includes(true));
    await page.evaluate(()=>renderForm({...syncProps,values:{name:"first"}},"sync"));
    assert.equal(await page.getByLabel("Name").inputValue(),"edited");
    await page.evaluate(()=>renderForm({...syncProps,values:{name:"second"}},"sync"));
    await page.waitForFunction(()=>document.querySelector('input[name="name"]').value==="second");
    await page.waitForFunction(()=>dirty.at(-1)===false);
    await page.evaluate(()=>renderForm({schema:syncSchema,values:{name:"third"}},"initial"));
    await page.waitForFunction(()=>document.querySelector('input[name="name"]').value==="third");
    await page.getByLabel("Name").fill("draft");
    await page.evaluate(()=>renderForm({schema:syncSchema,values:{name:"fourth"}},"initial"));
    assert.equal(await page.getByLabel("Name").inputValue(),"draft");
  });

  await scenario("validation handles empty collections and retries, async submit is awaited", async () => {
    await page.evaluate(() => {
      window.submitted=[];window.errors=[];window.done=false;
      renderForm({schema:[
        {type:"text",name:"name",label:"Name"},
        {type:"array",name:"items",label:"Items",fields:[{type:"text",name:"item",label:"Item",initialValue:"ok"}]},
      ],asForm:true,submitButton:h("button",{type:"submit"},"Save"),
        validate:{name:async({value})=>value?undefined:"Name required",items:({value})=>value.length?undefined:"Add items"},
        onError:error=>errors.push(error),
        onSubmit:async values=>{await new Promise(r=>setTimeout(r,80));submitted.push(values);window.done=true;}
      },"validation");
    });
    await page.getByRole("button",{name:"Save"}).click();
    await page.getByText("Add items", {exact:true}).waitFor();
    await page.getByText("Name required",{exact:true}).waitFor();
    assert.deepEqual(await page.evaluate(()=>errors[0]),{name:"Name required",items:"Add items"});
    await page.getByLabel("Name",{exact:true}).fill("Saji");
    await page.getByRole("button",{name:"Add",exact:true}).click();
    const value=await page.evaluate(async()=>{
      const first=formRef.current.submit();const second=formRef.current.submit();
      if(first!==second) throw Error("duplicate submit");
      await first;return {done,submitted};
    });
    assert.equal(value.done,true);
    assert.deepEqual(value.submitted,[{name:"Saji",items:[{item:"ok"}]}]);
    assert.equal(await page.getByText("Add items",{exact:true}).count(),0);
  });

  await scenario("numeric opt-in, field-change helper and cycle protection", async () => {
    await page.evaluate(() => {
      window.cycles=[];window.events=[];
      renderForm({schema:[{type:"number",name:"qty",label:"Quantity",valueAsNumber:true},
        {type:"number",name:"legacy",label:"Legacy"},
        {type:"text",name:"a",label:"A"}, {type:"text",name:"b",label:"B"},{type:"text",name:"c",label:"C"}],
        onFieldChange:{qty:({value,setValues})=>{events.push(value);setValues({a:String(value),c:"updated"});},
          a:({value,setValue})=>setValue("b",value+"!"),
          b:({value,setValue})=>setValue("a",value+"!")},
        onFieldChangeError:(error,path)=>cycles.push([error.message,path])
      },"changes");
    });
    await page.getByLabel("Quantity").fill("4");
    await page.getByLabel("Legacy").fill("7");
    await page.waitForFunction(()=>cycles.length>0);
    const values=await page.evaluate(()=>formRef.current.getValues());
    assert.equal(values.qty,4);
    assert.equal(values.legacy,"7");
    assert.equal(values.c,"updated");
    assert.equal(values.b,"4!");
    assert.ok((await page.evaluate(()=>cycles[0][0])).includes("Circular"));
  });

  await scenario("native RHF validation is preserved for custom renderers", async () => {
    await page.evaluate(() => {
      window.nativeErrors=[];
      const custom=({fieldSchema,control})=>h(Controller,{name:fieldSchema.name,control,rules:{required:"Native required"},
        render:({field})=>h("input",{...field,value:field.value??"","aria-label":"Custom"})});
      renderForm({schema:[{type:"custom",name:"custom",label:"Custom"}],uiConfig:{renderersByType:{custom}},
        onError:errors=>nativeErrors.push(errors)},"native");
    });
    await page.getByRole("button",{name:"Submit",exact:true}).click();
    await page.waitForFunction(()=>nativeErrors.length===1);
    assert.deepEqual(await page.evaluate(()=>nativeErrors[0]),{custom:"Native required"});
  });

  await scenario("v2 transparent layouts, native numeric values, container validation and typed submit result", async () => {
    await page.evaluate(() => {
      renderV2({
        schema:[{type:"group",name:"header",label:"Header",fields:[
          {type:"text",name:"name",label:"Name",required:true},
        ]},{type:"array",name:"rows",label:"Rows",rules:{minLength:1},fields:[
          {type:"number",name:"quantity",label:"Quantity",rules:{integer:true,min:1},required:true},
        ]}],
        plugins:[{name:"labels",uiConfig:{labels:{add:"Append",submit:"Save"}}}],
      },"v2-layout");
    });
    await page.getByLabel("Name",{exact:true}).waitFor();
    const invalid=await page.evaluate(()=>formRef.current.submit());
    assert.equal(invalid.status,"invalid");
    assert.deepEqual(Object.keys(invalid.errors).sort(),["name","rows"]);
    await page.getByText("Minimum length is 1",{exact:true}).waitFor();
    await page.getByLabel("Name",{exact:true}).fill("Saji");
    await page.getByRole("button",{name:"Append",exact:true}).click();
    await page.getByLabel("Quantity",{exact:true}).fill("4");
    const submitted=await page.evaluate(()=>formRef.current.submit());
    assert.deepEqual(submitted,{status:"submitted",values:{name:"Saji",rows:[{quantity:4}]}});
  });

  await scenario("v2 computed dependencies avoid repeating an unchanged schema request", async () => {
    await page.evaluate(() => {
      window.requests=0;
      renderV2({
        schema:[{type:"object",name:"info",label:"Info",fields:[
          {type:"text",name:"country",label:"Country",initialValue:"US"},
          {type:"text",name:"notes",label:"Notes"},
          {type:"text",name:"city",label:"City",dependsOn:["info.country"]},
        ]}],
        updateFieldSchema:{"info.city":({values})=>{requests++;return {label:"City "+values["info.country"]};}},
      },"v2-deps");
    });
    await page.getByLabel("City US").waitFor();
    await page.waitForTimeout(80);
    const baseline=await page.evaluate(()=>requests);
    await page.getByLabel("Notes").fill("Unrelated");
    await page.waitForTimeout(80);
    assert.equal(await page.evaluate(()=>requests),baseline);
    await page.getByLabel("Country").fill("CA");
    await page.getByLabel("City CA").waitFor();
  });

  assert.deepEqual(pageErrors, []);
  console.log(`\n${results.length} browser scenarios passed; no uncaught browser exceptions.`);
} finally {
  await browser?.close();
  await server.close();
}
