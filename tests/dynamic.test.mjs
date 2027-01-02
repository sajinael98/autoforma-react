import test from "node:test";
import assert from "node:assert/strict";
import { startSchemaUpdate } from "../dist/utils/dynamicSchema.js";

const field = {type:"text",name:"city",label:"City"};
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));

test("dynamic schema ignores older asynchronous results even when a handler ignores the signal", async () => {
  const outcomes=[];let oldSignal;
  const handler=async ({values,signal})=>{
    if(values.country==="old") oldSignal=signal;
    await wait(values.country==="old"?40:5);
    return {label:values.country};
  };
  const abortOld=startSchemaUpdate(handler,field,{country:"old"},patch=>outcomes.push(patch),assert.fail);
  await wait(1);abortOld();
  startSchemaUpdate(handler,field,{country:"new"},patch=>outcomes.push(patch),assert.fail);
  await wait(60);
  assert.equal(oldSignal.aborted,true);
  assert.deepEqual(outcomes,[{label:"new"}]);
});

test("dynamic schema reports only current rejections and supports no-op patches", async () => {
  const errors=[];const results=[];
  const handler=async ({values})=>{await wait(5);if(values.fail)throw Error("offline");};
  const cancel=startSchemaUpdate(handler,field,{fail:true},patch=>results.push(patch),error=>errors.push(error.message));
  cancel();
  startSchemaUpdate(handler,field,{fail:true},patch=>results.push(patch),error=>errors.push(error.message));
  startSchemaUpdate(handler,field,{fail:false},patch=>results.push(patch),error=>errors.push(error.message));
  await wait(25);
  assert.deepEqual(errors,["offline"]);
  assert.deepEqual(results,[undefined]);
});
