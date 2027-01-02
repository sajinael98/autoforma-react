import {readFile} from "node:fs/promises";
const report=JSON.parse(await readFile(process.argv[2],"utf8"));
const fmt=x=>x==null?"—":x.toFixed(1);
const mb=x=>fmt(x/1024/1024);
console.log("# AutoForma browser benchmark"+(report.settings.profile?" — React profiling build":""));
if(report.settings.profile)console.log("\nDiagnostic profile only: timings and bundles include profiling overhead and must not be compared with ordinary production results.");
console.log("\nChromium "+report.environment.chromium+"; React "+report.environment.react+"; Node "+report.environment.node+"; "+report.environment.os);
console.log("\nAll times in milliseconds, post-GC incremental JS heap in MiB. Input delay is input event to a double requestAnimationFrame paint opportunity, not INP. Median / p95, nearest-rank p95.");
console.log("\n| Engine | Fields | Ready median / p95 | Input median / p95 | Submit median / p95 | Invalid median / p95 | Heap median |");
console.log("|---|---:|---:|---:|---:|---:|---:|");
for(const c of report.cases){
  const s=c.summary;
  const pair=m=>fmt(s[m]?.median)+" / "+fmt(s[m]?.p95);
  console.log("| "+c.engine+" "+report.versions[c.engine]+" | "+c.count+" | "+pair("readyMs")+" | "+pair("inputMs")+" | "+pair("validSubmitMs")+" | "+pair("invalidSubmitMs")+" | "+mb(s.heapDeltaBytes.median)+" |");
}
console.log("\n## "+(report.settings.profile?"Profiling":"Production")+" workload bundle including React (Gzip KiB)");
console.log("\n| Engine | JS | CSS | Total |\n|---|---:|---:|---:|");
for(const [engine,s] of Object.entries(report.bundles)) console.log("| "+engine+" | "+fmt(s.jsGzipBytes/1024)+" | "+fmt(s.cssGzipBytes/1024)+" | "+fmt((s.jsGzipBytes+s.cssGzipBytes)/1024)+" |");
if(report.arrays.length){
  console.log("\n## AutoForma array workload\n\n| Rows × 4 fields | Ready (ms) | Add (ms) | Remove (ms) | Submit (ms) | Heap (MiB) |\n|---|---:|---:|---:|---:|---:|");
  for(const c of report.arrays) console.log("| "+c.rows+" | "+fmt(c.readyMs)+" | "+fmt(c.addMs)+" | "+fmt(c.removeMs)+" | "+fmt(c.submitMs)+" | "+mb(c.heapDeltaBytes)+" |");
}
if(report.stress)console.log("\nMount/unmount stress: "+report.stress.cycles+" cycles, "+report.stress.fieldsPerCycle+" fields, post-GC retention delta "+mb(report.stress.retainedDeltaBytes)+" MiB.");
if(report.arrayStress)console.log("\nArray stress: "+report.arrayStress.operations+" add/remove operations, post-GC retention delta "+mb(report.arrayStress.retainedDeltaBytes)+" MiB.");
if(report.settings.profile){
  console.log("\n## Profiling build: React commits per input event\n\n| Engine | Fields | Commit count median / p95 | Render duration median / p95 (ms) |\n|---|---:|---:|---:|");
  for(const c of report.cases)console.log("| "+c.engine+" | "+c.count+" | "+fmt(c.summary.inputCommitCount.median)+" / "+fmt(c.summary.inputCommitCount.p95)+" | "+fmt(c.summary.inputRenderMs.median)+" / "+fmt(c.summary.inputRenderMs.p95)+" |");
}
console.log("\nComplete cases: "+report.cases.length+"; failures: "+report.failures.length+".");
if(report.failures.length)for(const f of report.failures) console.log("\n- Failure: "+(f.engine||f.scenario)+" "+(f.count||f.rows||"")+": "+String(f.message).split("\n")[0]);
