import test from "node:test";
import assert from "node:assert/strict";
import { createFormControl } from "react-hook-form";
import { submitForm, subscribeFieldChanges } from "../dist/utils/formLifecycle.js";

function makeForm(values) {
  const form = createFormControl({ defaultValues: values });
  form.subscribe({ formState: {values: true, isSubmitting: true, errors: true}, callback: () => {} });
  return form;
}

test("RHF integration: custom errors clear on retry, async submit awaits completion and deduplicates", async () => {
  const form = makeForm({ name: "", items: [] });
  form.register("name");
  const state = { pending:null, validationPaths:[] };
  const errors = [];
  const submitted = [];
  const options = {
    validate: {name: async ({value})=>value ? undefined:"Required",items:({value})=>value.length ? undefined:"Add rows"},
    onError: error=>errors.push(error),
    onSubmit: async values=>{await new Promise(resolve=>setTimeout(resolve,20));submitted.push(values);},
  };
  await submitForm(form, options, state);
  assert.deepEqual(errors,[{name:"Required",items:"Add rows"}]);
  assert.equal(form.getFieldState("items").error.message,"Add rows");
  form.setValue("name","Saji");form.setValue("items",[{id:1}]);
  const a=submitForm(form, options, state);const b=submitForm(form, options, state);
  assert.equal(a,b);
  await a;
  assert.deepEqual(submitted,[{name:"Saji",items:[{id:1}]}]);
  assert.equal(form.getFieldState("items").error,undefined);
  assert.equal(state.pending,null);
});

test("RHF integration: native rules still run and rejected submissions propagate", async () => {
  const form=makeForm({email:""});
  form.register("email",{required:"Email required"});
  const state={pending:null,validationPaths:[]};let errors;let rejected;
  const options={onError:value=>errors=value,onSubmitError:error=>rejected=error,onSubmit:()=>{throw Error("API failed");}};
  await submitForm(form,options,state);
  assert.deepEqual(errors,{email:"Email required"});
  form.setValue("email","saji@example.com");
  await assert.rejects(submitForm(form,options,state),/API failed/);
  assert.equal(rejected.message,"API failed");
  assert.equal(state.pending,null);
});

test("RHF integration: field-change operations run once, cascade and prevent cycles", () => {
  const form = makeForm({qty:0,a:"",b:"",c:""});
  const events=[]; const cycles=[];
  for(const key of ["qty","a","b","c"]) form.register(key);
  const subscription=subscribeFieldChanges(form,{
    onFieldChange:{
      qty:({value,setValues})=>{events.push(value);setValues({a:String(value),c:"updated"});},
      a:({value,setValue})=>setValue("b",value+"!"),
      b:({value,setValue})=>setValue("a",value+"!"),
    },
    onFieldChangeError:(error,path)=>cycles.push([error.message,path]),
  },()=>false);
  form.setValue("qty",4);
  assert.deepEqual(events,[4]);
  assert.deepEqual(form.getValues(),{qty:4,a:"4",b:"4!",c:"updated"});
  assert.equal(cycles.length,1);
  assert.match(cycles[0][0],/Circular/);
  subscription.unsubscribe();
});

test("v2 submission returns discriminated results, including cancellation of obsolete validation", async () => {
  const form = makeForm({name:""});
  form.register("name");
  const state={pending:null,validationPaths:[],generation:0};
  const options={validate:{name:({value})=>value?undefined:"Required"},onSubmit:()=>{}};
  assert.deepEqual(await submitForm(form,options,state),{status:"invalid",errors:{name:"Required"}});
  form.setValue("name","Saji");
  assert.deepEqual(await submitForm(form,options,state),{status:"submitted",values:{name:"Saji"}});
  let release;let entered;
  const started=new Promise(resolve=>entered=resolve);
  const waiting=new Promise(resolve=>release=resolve);
  let called=false;
  const pending=submitForm(form,{validate:{name:async()=>{entered();await waiting;return "Stale";}},
    onSubmit:()=>{called=true;}},state);
  await started;
  state.generation++;
  form.reset({name:"Other record"});
  release();
  assert.deepEqual(await pending,{status:"cancelled"});
  assert.equal(form.getFieldState("name").error,undefined);
  assert.equal(called,false);
});

test("v2 container errors cannot overwrite child fields named type or message", async () => {
  const form=makeForm({items:[{type:"",message:""}]});
  form.register("items.0.type");
  form.register("items.0.message");
  const state={pending:null,validationPaths:[]};
  const options={validate:{items:()=> "Collection error","items.type":()=> "Type error","items.message":()=> "Message error"},
    validationContainers:new Set(["items"]),onSubmit:()=>{}};
  const result=await submitForm(form,options,state);
  assert.deepEqual(result,{status:"invalid",errors:{items:"Collection error","items.0.type":"Type error","items.0.message":"Message error"}});
  assert.equal(form.getFieldState("items.__autoformaError").error.message,"Collection error");
  assert.equal(form.getFieldState("items.0.type").error.message,"Type error");
  const retry=await submitForm(form,{...options,validate:{}},state);
  assert.equal(retry.status,"submitted");
});
