import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToString } from "react-dom/server";
import { FormGenerator, SchemaRenderer, Controller } from "autoforma-react";
const h = React.createElement;
const render = props => renderToString(h(FormGenerator,{onSubmit:()=>{},...props}));

test("server rendering: built-in fields have labels, initial values, readonly and no hidden fields", () => {
  const html=render({schema:[
    {type:"text",name:"name",label:"Full name",initialValue:"Saji",readonly:true},
    {type:"checkbox",name:"active",label:"Active",initialValue:true,readonly:true},
    {type:"select",name:"status",label:"Status",options:[{label:"Open",value:"open"}],initialValue:"open",readonly:true},
    {type:"text",name:"hidden",label:"Hidden field",visible:false},
  ]});
  assert.match(html,/<label for="[^"]+">Full name<\/label>/);
  assert.match(html,/readOnly=""[^>]*value="Saji"/i);
  assert.match(html,/type="checkbox"[^>]*disabled=""[^>]*checked=""/);
  assert.match(html,/<select[^>]*disabled=""/);
  assert.doesNotMatch(html,/Hidden field/);
  assert.match(html,/<button type="button">Submit<\/button>/);
});

test("server rendering: readonly containers propagate and custom submit node is rendered", () => {
  const html=render({schema:[
    {type:"object",name:"record",label:"Record",readonly:true,fields:[
      {type:"array",name:"rows",label:"Rows",initialValue:[{name:"x"}],fields:[
        {type:"text",name:"name",label:"Name"},
      ]},
    ]},
  ],asForm:true,submitButton:h("button",{type:"submit"},"Save")});
  assert.match(html,/<form[^>]*>/);
  assert.match(html,/readOnly=""[^>]*value="x"/i);
  assert.doesNotMatch(html,/>Add<|>Remove</);
  assert.match(html,/<button type="submit">Save<\/button>/);
});

test("server rendering: custom recursive schemas, normalized/exact renderer priority and readonly propagation", () => {
  const custom=({fieldSchema})=>h("span",null,fieldSchema.name+":"+fieldSchema.readonly);
  const section=({fieldSchema})=>h(SchemaRenderer,{schema:fieldSchema.fields});
  const html=render({schema:[
    {type:"section",name:"group",label:"Group",readonly:true,fields:[{type:"custom",name:"child",label:"Child"}]},
    {type:"array",name:"rows",label:"Rows",initialValue:[{},{}],fields:[{type:"custom",name:"value",label:"Value"}]},
  ],uiConfig:{renderersByType:{custom,section},renderersByName:{
    "rows.value":()=>h("strong",null,"normalized"),
    "rows.1.value":()=>h("strong",null,"exact"),
  }}});
  assert.match(html,/child:true/);
  assert.match(html,/<strong>normalized<\/strong>/);
  assert.match(html,/<strong>exact<\/strong>/);
});

test("server rendering: consumer-defined Controller renderer remains supported", () => {
  const html=render({schema:[{type:"custom",name:"amount",label:"Amount",initialValue:12}],
    uiConfig:{renderersByType:{custom:({fieldSchema,control})=>
      h(Controller,{name:fieldSchema.name,control,render:({field})=>h("input",field)})}}});
  assert.match(html,/value="12"/);
});

test("v2 typed AutoForm renders transparent layout, configurable wrapper, textarea and internationalized labels", async () => {
  const { AutoForm, definePlugin } = await import("autoforma-react");
  const html=renderToString(h(AutoForm,{
    schema:[{type:"group",name:"identity",label:"Identity",fields:[
      {type:"textarea",name:"message",label:"Message",description:"Describe the issue",required:true,initialValue:"Hello"},
      {type:"select",name:"country",label:"Country",options:[{label:"US",value:"US"}]},
    ]}],
    plugins:[definePlugin({name:"labels",uiConfig:{labels:{submit:"Save record",selectPlaceholder:"Select country"}},
    })],
    uiConfig:{fieldWrapper:({fieldSchema,children})=>h("section",{"data-path":fieldSchema.name},children)},
    readonly:true,onSubmit:()=>{},
  }));
  assert.match(html,/<form/);
  assert.match(html,/data-path="message"/);
  assert.match(html,/<textarea[^>]*readOnly=""[^>]*>Hello<\/textarea>/i);
  assert.match(html,/aria-required="true"/);
  assert.match(html,/Describe the issue/);
  assert.match(html,/Select country/);
  assert.match(html,/Save record/);
  assert.doesNotMatch(html,/name="identity.message"/);
});

test("server rendering: native rows support nested containers, layouts, dynamic fields and wrappers", () => {
  const schema = [{ type: "array", name: "rows", label: "Rows", initialValue: [{}], fields: [
    { type: "object", name: "detail", label: "Detail", fields: [
      { type: "text", name: "name", label: "Name", initialValue: "Nested" },
    ] },
    { type: "array", name: "lines", label: "Lines", initialValue: [{}], fields: [
      { type: "number", name: "quantity", label: "Quantity", initialValue: 2 },
    ] },
    { type: "group", name: "group", label: "Group", fields: [
      { type: "text", name: "code", label: "Code", initialValue: "Code" },
    ] },
    { type: "text", name: "dynamic", label: "Dynamic", dependsOn: ["rows.code"] },
  ] }];
  const html = render({ schema, updateFieldSchema: { "rows.dynamic": () => ({ label: "Updated" }) } });
  for (const path of ["rows.0.detail.name", "rows.0.lines.0.quantity", "rows.0.code", "rows.0.dynamic"]) {
    assert.ok(html.includes(`name="${path}"`), path);
  }
  const wrapped = render({ schema, uiConfig: {
    fieldWrapper: ({ fieldSchema, children }) => h("section", { "data-path": fieldSchema.name }, children),
  } });
  assert.match(wrapped, /data-path="rows\.0\.detail"/);
});
