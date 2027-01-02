import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { compileSchema, combineValidators, createPluginRegistry, definePlugin, createAutoForma, useWatch } from "autoforma-react";
import { runCustomValidation } from "../dist/utils/validation.js";

const text = (name, extra={}) => ({ type:"text",name,label:name,...extra });
const number = (name, extra={}) => ({ type:"number",name,label:name,...extra });

test("schema runtime boundary rejects malformed JSON-like input without partially compiling it",()=>{
  assert.throws(()=>compileSchema(null),/Schema must be an array/);
  const invalid=[
    [null,/Field definition must be an object/],
    [text("nested.name"),/relative path segment/],
    [text("17"),/relative path segment/],
    [text("__autoformaError"),/Reserved field name/],
    [text("withoutType",{type:""}),/Field type is required/],
    [text("wrongLabel",{label:42}),/Field label must be a string/],
    [text("invalidLayout",{layout:true}),/native data field cannot also be a layout/],
    [text("unsafeDependency",{dependsOn:["constructor.prototype"]}),/safe dot paths/],
    [text("bracketDependency",{dependsOn:["rows[0]"]}),/safe dot paths/],
    [text("notAnArray",{dependsOn:"x"}),/safe dot paths/],
    [text("leaf",{fields:[text("child")]}),/scalar field cannot contain child fields/],
    [{type:"group",name:"layout",label:"Layout",fields:[],initialValue:"bad"},/layout cannot define value defaults/],
    [{type:"select",name:"choice",label:"Choice",options:[{label:"A",value:"a"},{label:"Again",value:"a"}]},/Duplicate select option values/],
  ];
  for(const [field,expected] of invalid)assert.throws(()=>compileSchema([field]),expected);
  assert.throws(()=>compileSchema([text("same"),text("same")]),/Duplicate sibling name/);
});
test("validation rules reject malformed rules and support all documented message overrides",async()=>{
  for(const [rules,expected] of [
    [[],/rules must be an object/],[{max:Infinity},/Invalid rule: max/],
    [{minLength:-1},/Invalid rule: minLength/],[{minLength:5,maxLength:1},/minLength exceeds maxLength/],
    [{pattern:"not a regex"},/pattern must be a RegExp/],[{when:7},/when must be a function/],
  ]) assert.throws(()=>compileSchema([text("x",{rules})]),expected);
  const compiled=compileSchema([
    number("qty",{required:true,rules:{integer:true,min:1,max:5,messages:{required:"Missing",integer:"Integer",min:"Too small",max:"Too large"}}}),
    text("code",{rules:{minLength:2,maxLength:4,pattern:/^[A-Z]+$/,messages:{minLength:"Too short",maxLength:"Too long",pattern:"Uppercase only"}}}),
    {type:"checkbox",name:"active",label:"Active",required:true},
  ]);
  assert.deepEqual(await runCustomValidation({qty:null,code:"a",active:"yes"},compiled.validators),
    {qty:"Missing",code:"Too short",active:"Active must be a boolean"});
  assert.deepEqual(await runCustomValidation({qty:1.5,code:"ABCDE",active:false},compiled.validators),{qty:"Integer",code:"Too long"});
  assert.deepEqual(await runCustomValidation({qty:0,code:"ab",active:true},compiled.validators),{qty:"Too small",code:"Uppercase only"});
  assert.deepEqual(await runCustomValidation({qty:6,code:"ABC",active:false},compiled.validators),{qty:"Too large"});
  assert.deepEqual(await runCustomValidation({qty:3,code:"ABC",active:false},compiled.validators),{});
  assert.deepEqual(await runCustomValidation({qty:3,code:"",active:false},compiled.validators),{});
});
test("plugin schema hooks can return multiple errors and exceptions are surfaced as schema issues",()=>{
  const renderer=()=>null;
  const registry=createPluginRegistry([definePlugin({name:"check",fieldTypes:[
    {type:"multi",renderer,validateSchema:()=>["First problem","Second problem"]},
    {type:"broken",renderer,defaultValue:()=>{throw Error("Default failed");}},
  ]})]);
  assert.throws(()=>compileSchema([{type:"multi",name:"x",label:"X"}],registry),error=>error.message.includes("First problem")&&error.message.includes("Second problem"));
  assert.throws(()=>compileSchema([{type:"broken",name:"x",label:"X"}],registry),/Field plugin failed: Default failed/);
});
test("async plugin validation either short circuits or awaits the next user validator",async()=>{
  const calls=[];
  const registry=createPluginRegistry([definePlugin({name:"async",fieldTypes:[{
    type:"remote",renderer:()=>null,validateValue:async({value})=>{calls.push("plugin");return value==="bad"?"Plugin rejected":undefined;},
  }]})]);
  const compiled=compileSchema([{type:"remote",name:"code",label:"Code"}],registry);
  const validators=combineValidators(compiled.validators,{code:async({value})=>{calls.push("user");return value==="reserved"?"Reserved":undefined;}});
  assert.deepEqual(await runCustomValidation({code:"bad"},validators),{code:"Plugin rejected"});
  assert.deepEqual(calls,["plugin"]); calls.length=0;
  assert.deepEqual(await runCustomValidation({code:"reserved"},validators),{code:"Reserved"});
  assert.deepEqual(calls,["plugin","user"]);
  assert.deepEqual(await runCustomValidation({code:"ok"},validators),{});
});
test("factory descendants share the typed runtime and the provided initial values during SSR",()=>{
  const factory=createAutoForma({plugins:[definePlugin({name:"shared",uiConfig:{labels:{submit:"Shared save"}}})]});
  const schema=factory.defineSchema([text("name",{initialValue:"Example"})]);
  const validators=factory.defineValidators({name:({value})=>value?undefined:"Required"});
  const changes=factory.defineFieldChanges({name:()=>{}});
  function Child(){
    const {control}=factory.useFormContext();
    const value=useWatch({control,name:"name"});
    return React.createElement("strong",null,value);
  }
  const html=renderToString(React.createElement(factory.Form,{
    schema,validate:validators,onFieldChange:changes,onSubmit:()=>{},values:{name:"Existing record"},
    plugins:[definePlugin({name:"local",uiConfig:{labels:{submit:"Local save"}}})],
  },React.createElement(Child)));
  assert.match(html,/<strong>Existing record<\/strong>/);
  assert.match(html,/Local save/);
});
