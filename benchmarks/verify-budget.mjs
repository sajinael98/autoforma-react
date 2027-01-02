import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const file=process.argv[2];
if(!file)throw Error("Usage: node benchmarks/verify-budget.mjs <report.json>");
const report=JSON.parse(await readFile(file,"utf8"));
assert.equal(report.schemaVersion,1);
assert.deepEqual(report.failures,[],"A benchmark correctness check failed");
assert.ok(!report.settings.profile,"Do not compare profiling-build timings with production budgets");
const gates=[
  {count:10,ready:500,submit:500,heap:10},
  {count:100,ready:1000,submit:1000,heap:24},
  {count:500,ready:2500,submit:2000,heap:64},
  {count:1000,ready:5000,submit:3000,heap:128},
];
for(const expected of gates){
  const c=report.cases.find(x=>x.engine==="autoforma"&&x.count===expected.count);
  assert.ok(c,"Missing AutoForma "+expected.count+"-field case");
  const {summary}=c;
  assert.ok(c.samples.length>=3,"At least three measured samples are required");
  assert.ok(summary.readyMs.p95<=expected.ready,"Mount budget exceeded: "+expected.count);
  assert.ok(summary.validSubmitMs.p95<=expected.submit,"Submit budget exceeded: "+expected.count);
  assert.ok(summary.invalidSubmitMs.p95<=expected.submit,"Invalid-submit budget exceeded: "+expected.count);
  assert.ok(summary.inputMs.p95<=350,"Input-to-frame budget exceeded: "+expected.count);
  assert.ok(summary.heapDeltaBytes.p95<=expected.heap*1024*1024,"Heap growth budget exceeded: "+expected.count);
}
for(const rows of [100,500]){
  const c=report.arrays.find(x=>x.rows===rows);
  assert.ok(c,"Missing nested array case: "+rows);
  assert.ok(c.inputCount===rows*4);
  assert.ok(c.readyMs<=10000&&c.addMs<=5000&&c.removeMs<=5000&&c.submitMs<=5000,"Array guardrail exceeded: "+rows);
}
assert.ok(report.stress?.cycles>=25,"Missing lifecycle stress");
assert.ok(report.arrayStress?.operations>=100,"Missing row lifecycle stress");
assert.ok(report.stress.retainedDeltaBytes<64*1024*1024,"Unexpected post-GC heap retention in mount/unmount stress");
assert.ok(report.arrayStress.retainedDeltaBytes<64*1024*1024,"Unexpected post-GC heap retention in array stress");
console.log("PASS: all AutoForma correctness and coarse performance guardrails");
