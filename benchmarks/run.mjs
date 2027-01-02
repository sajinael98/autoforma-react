import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { availableParallelism, cpus, platform, arch, release, totalmem } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = fileURLToPath(new URL(".",import.meta.url));
const profile = process.env.BENCH_PROFILE === "1";
const dist = path.join(root, profile ? "dist-profile" : "dist");
const bundleSizes=JSON.parse(await readFile(path.join(dist,"bundles.json"),"utf8"));
const envList = (name, fallback) => process.env[name] !== undefined ? process.env[name].split(",").filter(Boolean) : fallback;
const engines=envList("BENCH_ENGINES",["autoforma","rhf","rjsf","formily","survey"]);
const sizes=envList("BENCH_SIZES",["10","100","500","1000"]).map(Number);
const repeat=Number(process.env.BENCH_REPEAT || 5);
const typing=Number(process.env.BENCH_TYPING || 3);
const warmups=Number(process.env.BENCH_WARMUPS ?? 1);
const arrayRows=envList("BENCH_ARRAY_ROWS",["100","500"]).map(Number);
const stress=Number(process.env.BENCH_STRESS ?? 100);
const arrayStressPairs=Number(process.env.BENCH_ARRAY_STRESS_PAIRS ?? 500);
for(const n of [...sizes,repeat,typing,warmups,...arrayRows,stress,arrayStressPairs]) assert.ok(Number.isInteger(n)&&n>=0,"Invalid benchmark parameters");
assert.ok(repeat>0&&typing>0&&sizes.every(n=>n>0));
const timeout=Number(process.env.BENCH_TIMEOUT||60000);
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml"};
const server=createServer(async(req,res)=>{
  try {
    const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    let file=path.resolve(dist,"."+pathname);
    if(file!==dist&&!file.startsWith(dist+path.sep)){res.writeHead(403).end();return;}
    if((await stat(file)).isDirectory())file=path.join(file,"index.html");
    res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});
    res.end(await readFile(file));
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const url="http://127.0.0.1:"+server.address().port;
let browser; const cases=[]; const arrays=[]; const failures=[]; let stressResult=null; let arrayStressResult=null;
const engineVersions={
  ...(engines.includes("autoforma-before") ? {"autoforma-before":process.env.BENCH_BASELINE_SHA || "baseline-build"} : {}),
  autoforma:(JSON.parse(await readFile(path.join(root,"../package.json"),"utf8"))).version,
  rhf:(JSON.parse(await readFile(path.join(root,"node_modules/react-hook-form/package.json"),"utf8"))).version,
  rjsf:(JSON.parse(await readFile(path.join(root,"node_modules/@rjsf/core/package.json"),"utf8"))).version,
  formily:(JSON.parse(await readFile(path.join(root,"node_modules/@formily/react/package.json"),"utf8"))).version,
  survey:(JSON.parse(await readFile(path.join(root,"node_modules/survey-react-ui/package.json"),"utf8"))).version,
};
const stats=values=>{
  if (!values.length) return null;
  const a=[...values].sort((a,b)=>a-b);
  const percentile=p=>a[Math.max(0,Math.ceil(a.length*p)-1)];
  return {n:a.length,median:a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2,p95:percentile(.95),min:a[0],max:a.at(-1)};
};
const heap=async cdp=>{
  await cdp.send("HeapProfiler.collectGarbage");
  return (await cdp.send("Runtime.getHeapUsage")).usedSize;
};
const inputLocator=page=>page.locator("#root input[type=text]:visible, #root input:not([type]):visible");
async function open(engine){
  const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1});
  const page=await context.newPage();
  page.setDefaultTimeout(timeout);
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const cdp=await context.newCDPSession(page);
  await page.goto(url+"/"+engine+"/");
  await page.waitForFunction(()=>Boolean(window.benchmark),{},{timeout});
  return {context,page,cdp,errors};
}
async function submit(page){
  await page.evaluate(()=>benchmark.armSubmit());
  await page.locator("[data-bench-submit]").click({timeout});
  return page.evaluate(ms=>Promise.race([benchmark.waitForSubmit(),new Promise((_,reject)=>setTimeout(()=>reject(Error("No submit result")),ms))]),timeout);
}
async function flat(engine,count){
  const {context,page,cdp,errors}=await open(engine);
  try {
    const before=await heap(cdp);
    const mount=await page.evaluate(n=>benchmark.mount(n),count);
    assert.equal(mount.inputCount,count);
    const after=await heap(cdp);
    const first=inputLocator(page).first();
    await first.click();
    const original=await first.inputValue();
    assert.equal(original,"value",engine+" did not load defaults");
    const keys=[];
    const inputCommits=[];
    const mountCommits=profile?await page.evaluate(()=>benchmark.getCommits()):null;
    for(let n=0;n<typing;n++){
      await page.evaluate(()=>benchmark.armInput());
      await first.press("End");
      await page.keyboard.type("x");
      await page.waitForFunction(()=>benchmark.getInputMeasurement()!==null);
      keys.push(await page.evaluate(()=>benchmark.getInputMeasurement()));
      if(profile)inputCommits.push(await page.evaluate(()=>benchmark.getInputCommits()));
    }
    const expected=original+"x".repeat(typing);
    assert.equal(await first.inputValue(),expected);
    const valid=await submit(page);
    assert.equal(valid.status,"submitted",engine+" rejected valid data");
    assert.equal(Object.keys(valid.values).length,count,engine+" submitted wrong data shape");
    assert.equal(valid.values.field0,expected,engine+" submitted stale data");
    for(let i=1;i<count;i++) assert.equal(valid.values["field"+i],"value");
    await first.fill("");
    const invalid=await submit(page);
    assert.equal(invalid.status,"invalid",engine+" accepted blank required field");
    assert.deepEqual(errors,[],"Page errors: "+errors.join("; "));
    return {readyMs:mount.readyMs,paintedMs:mount.paintedMs,inputMs:keys,validSubmitMs:valid.ms,invalidSubmitMs:invalid.ms,heapDeltaBytes:after-before,heapReadyBytes:after,...(profile?{mountCommits,inputCommits}:{})};
  } finally {await context.close();}
}
async function arrayCase(rows, engine = "autoforma"){
  const {context,page,cdp,errors}=await open(engine);
  try{
    const before=await heap(cdp);
    const m=await page.evaluate(n=>benchmark.mount(n,"array"),rows);
    const after=await heap(cdp);
    const add=page.getByRole("button",{name:"Add",exact:true});
    const remove=page.getByRole("button",{name:"Remove",exact:true}).first();
    const measure=async(locator,expected)=>{
      const start=await page.evaluate(()=>performance.now());
      await locator.click();
      await page.waitForFunction(n=>benchmark.textInputs()===n,expected);
      return page.evaluate(t=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()-t)))),start);
    };
    const addMs=await measure(add,(rows+1)*4);
    const removeMs=await measure(remove,rows*4);
    const submitResult=await submit(page);
    assert.equal(submitResult.status,"submitted");
    assert.equal(submitResult.values.rows.length,rows);
    assert.ok(submitResult.values.rows.every(row=>Object.keys(row).length===4&&Object.values(row).every(v=>v==="value")));
    assert.deepEqual(errors,[]);
    return {rows,inputCount:m.inputCount,readyMs:m.readyMs,paintedMs:m.paintedMs,addMs,removeMs,submitMs:submitResult.ms,heapDeltaBytes:after-before};
  }finally{await context.close();}
}
async function stressCase(cycles){
  const {context,page,cdp,errors}=await open("autoforma");
  try{
    for(let warmup=0;warmup<10;warmup++){await page.evaluate(()=>benchmark.mount(100));await page.evaluate(()=>benchmark.unmount());}
    const before=await heap(cdp);
    const checkpoints=[];
    for(let i=0;i<cycles;i++){
      await page.evaluate(()=>benchmark.mount(100));
      assert.equal(await inputLocator(page).count(),100);
      await page.evaluate(()=>benchmark.unmount());
      assert.equal(await inputLocator(page).count(),0);
      if((i+1)%25===0 || i+1===cycles)checkpoints.push({cycle:i+1,heapBytes:await heap(cdp)});
    }
    const after=await heap(cdp);
    assert.deepEqual(errors,[]);
    return {cycles,fieldsPerCycle:100,warmupCycles:10,heapBeforeBytes:before,heapAfterBytes:after,retainedDeltaBytes:after-before,checkpoints};
  }finally{await context.close();}
}
async function arrayStressCase(pairs){
  const {context,page,cdp,errors}=await open("autoforma");
  try{
    await page.evaluate(()=>benchmark.mount(10,"array"));
    const before=await heap(cdp);
    const checkpoints=[];
    // Synthetic DOM clicks test lifecycle correctness, not input latency.
    for(let i=0;i<pairs;i++){
      await page.getByRole("button",{name:"Add",exact:true}).evaluate(button=>button.click());
      await page.waitForFunction(()=>benchmark.textInputs()===44);
      await page.getByRole("button",{name:"Remove",exact:true}).last().evaluate(button=>button.click());
      await page.waitForFunction(()=>benchmark.textInputs()===40);
      if((i+1)%100===0 || i+1===pairs)checkpoints.push({pairs:i+1,heapBytes:await heap(cdp)});
    }
    const result=await submit(page);
    assert.equal(result.status,"submitted"); assert.equal(result.values.rows.length,10);
    assert.ok(result.values.rows.every(r=>Object.values(r).every(v=>v==="value")));
    assert.deepEqual(errors,[]);
    const after=await heap(cdp);
    return {pairs,operations:pairs*2,startingRows:10,heapBeforeBytes:before,heapAfterBytes:after,retainedDeltaBytes:after-before,checkpoints};
  }finally{await context.close();}
}
try{
  const executablePath=process.env.CHROMIUM_PATH || undefined;
  browser=await chromium.launch({executablePath,headless:true,args:["--no-sandbox"]});
  console.log("Browser:",browser.version(),"Node:",process.version,"React:",(JSON.parse(await readFile(path.join(root,"node_modules/react/package.json"),"utf8"))).version);
  for(const count of sizes){
    const results=Object.fromEntries(engines.map(engine=>[engine,[]]));
    const failed=new Set();
    for(let round=-warmups;round<repeat;round++){
      const offset=(round+warmups)%engines.length;
      const order=[...engines.slice(offset),...engines.slice(0,offset)];
      for(const engine of order){
        if(failed.has(engine))continue;
        try{
          const sample=await flat(engine,count);
          if(round>=0)results[engine].push(sample);
          console.log("CASE",engine,count,round<0?"warmup":round+1,"ready",sample.readyMs.toFixed(1),"submit",sample.validSubmitMs.toFixed(1));
        }catch(error){
          const failure={engine,count,round,message:error.stack||String(error)};
          failures.push(failure);failed.add(engine);console.error("FAIL",engine,count,error.message);
        }
      }
    }
    for(const engine of engines){
      const samples=results[engine];
      if(samples.length===repeat&&!failed.has(engine)) cases.push({
        engine,count,samples,
        summary:{readyMs:stats(samples.map(s=>s.readyMs)),paintedMs:stats(samples.map(s=>s.paintedMs)),inputMs:stats(samples.flatMap(s=>s.inputMs)),validSubmitMs:stats(samples.map(s=>s.validSubmitMs)),invalidSubmitMs:stats(samples.map(s=>s.invalidSubmitMs)),heapDeltaBytes:stats(samples.map(s=>s.heapDeltaBytes)),heapReadyBytes:stats(samples.map(s=>s.heapReadyBytes)),...(profile?{mountCommitCount:stats(samples.map(s=>s.mountCommits.length)),inputCommitCount:stats(samples.flatMap(s=>s.inputCommits.map(c=>c.length))),inputRenderMs:stats(samples.flatMap(s=>s.inputCommits.map(c=>c.reduce((sum,x)=>sum+x.actualDuration,0))))}:{})},
      });
    }
  }
  if(engines.includes("autoforma")){
    const arrayEngines=engines.filter(engine=>engine==="autoforma"||engine==="autoforma-before");
    for(const [index,rows] of arrayRows.entries()){
      const order=index%2===0?arrayEngines:[...arrayEngines].reverse();
      for(const engine of order)try{
        const sample=await arrayCase(rows,engine);
        const result=arrayEngines.length>1?{engine,...sample}:sample;
        arrays.push(result);console.log("ARRAY",JSON.stringify(result));
      }catch(error){failures.push({scenario:"array",engine,rows,message:error.stack||String(error)});console.error("FAIL array",rows,error.message);}
    }
    if(stress>0)try{stressResult=await stressCase(stress);console.log("STRESS",JSON.stringify(stressResult));}
    catch(error){failures.push({scenario:"stress",message:error.stack||String(error)});console.error("FAIL stress",error.message);}
    if(arrayStressPairs>0)try{arrayStressResult=await arrayStressCase(arrayStressPairs);console.log("ARRAY STRESS",JSON.stringify(arrayStressResult));}
    catch(error){failures.push({scenario:"array-stress",message:error.stack||String(error)});console.error("FAIL array stress",error.message);}
  }
}catch(error){
  failures.push({scenario:"runner",message:error.stack||String(error)});
  console.error("Benchmark runner failed:",error.message);
}finally{
  const report={schemaVersion:1,createdAt:new Date().toISOString(),environment:{node:process.version,chromium:browser?.version()||null,react:(JSON.parse(await readFile(path.join(root,"node_modules/react/package.json"),"utf8"))).version,os:platform()+" "+release(),arch:arch(),cpu:cpus()[0]?.model,cpuCount:cpus().length,availableParallelism:availableParallelism(),memoryBytes:totalmem(),ci:process.env.CI||null,commit:process.env.GITHUB_SHA||process.env.AUTOFORMA_SOURCE_SHA||null},settings:{engines,sizes,repeat,typing,warmups,arrayRows,stress,arrayStressPairs,profile,viewport:"1280x800",headless:true},versions:engineVersions,bundles:bundleSizes,cases,arrays,stress:stressResult,arrayStress:arrayStressResult,failures};
  const out=path.resolve(process.env.BENCH_OUT||path.join(root,"results",profile?"latest-profile.json":"latest.json"));
  await mkdir(path.dirname(out),{recursive:true});await writeFile(out,JSON.stringify(report,null,2)+"\n");
  console.log("REPORT",out,"cases",cases.length,"failures",failures.length);
  await browser?.close();await new Promise(resolve=>server.close(resolve));
  if(failures.length)process.exitCode=1;
}
