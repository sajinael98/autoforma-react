import { performance } from "node:perf_hooks";
import { compileSchema, generateInitialValues, combineValidators } from "autoforma-react";
import { runCustomValidation } from "../dist/utils/validation.js";

const fields = Array.from({length:1000}, (_, i)=>({type:"number",name:`field${i}`,label:`Field ${i}`,initialValue:1,rules:{min:0}}));
const rowFields = Array.from({length:8}, (_,i)=>({type:"number",name:`n${i}`,label:`Number ${i}`,initialValue:1,rules:{min:0}}));
const arraySchema = [{type:"array",name:"lines",label:"Lines",fields:rowFields}];
const input = {lines:Array.from({length:1000},(_,i)=>({id:i,n0:1}))};
const compiled = compileSchema(arraySchema);
const values = generateInitialValues(compiled.schema,input);
const validators = combineValidators(compiled.validators);
async function measure(label, fn) {
  for (let i=0;i<3;i++) await fn();
  const times=[];
  for (let i=0;i<15;i++) { const start=performance.now(); await fn(); times.push(performance.now()-start); }
  times.sort((a,b)=>a-b);
  console.log(`${label}: median ${times[7].toFixed(2)} ms; p95 ${times[14].toFixed(2)} ms`);
}
console.log(`Node ${process.version}; synthetic engine-only workload, not browser rendering`);
await measure("Compile 1,000 declared fields",()=>compileSchema(fields));
await measure("Initialize 1,000 rows / 8,000 numeric values",()=>generateInitialValues(compiled.schema,input));
await measure("Validate 8,000 values",()=>runCustomValidation(values,validators));
