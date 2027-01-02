import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Adapter } from "@benchmark/adapter";

const root = createRoot(document.getElementById("root"));
const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const textInputs = () => [...document.querySelectorAll("#root input[type=text], #root input:not([type])")].filter(input => !input.hidden && input.getClientRects().length);
let generation = 0;
let submitted;
let pending = null;
let inputProbe = null;
let commits = [];
let inputCommits = null;
const renderAdapter = ({key,...props}) => __BENCH_PROFILE__ ? <React.Profiler key={key} id="form" onRender={(_id,phase,actualDuration,baseDuration)=>commits.push({phase,actualDuration,baseDuration})}><Adapter {...props}/></React.Profiler> : <Adapter key={key} {...props}/>;
window.benchmark = {
  async mount(count, scenario = "flat") {
    flushSync(() => root.render(null));
    submitted = null;
    pending = null;
    commits=[];
    const start = performance.now();
    const fields = Array.from({length: count}, (_, index) => ({
      name: "field" + index,
      label: "Field " + index,
      value: "value",
      required: true,
    }));
    const report = (status, values) => {
      submitted = {status, values};
      if (pending) {
        pending.resolve({status, values, ms: performance.now() - pending.start});
        pending = null;
      }
    };
    flushSync(() => root.render(renderAdapter({key:++generation,fields,report,scenario})));
    const expected = scenario === "array" ? count * 4 : count;
    const timeout = performance.now() + 30000;
    while (textInputs().length !== expected) {
      if (performance.now() > timeout) throw Error("Expected " + expected + " visible inputs; found " + textInputs().length);
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    const readyMs = performance.now() - start;
    await nextPaint();
    return {readyMs, paintedMs: performance.now() - start, inputCount: textInputs().length};
  },
  async unmount() {
    flushSync(() => root.render(null));
    submitted = null;
    pending = null;
    await nextPaint();
  },
  armInput() {
    inputProbe = null;
    inputCommits=null;
    document.addEventListener("input", event => {
      if (!event.target.matches("#root input")) return;
      const start = performance.now();
      const commitStart=commits.length;
      nextPaint().then(() => { inputProbe = performance.now() - start; inputCommits=commits.slice(commitStart); });
    }, {once: true, capture: true});
  },
  getInputMeasurement: () => inputProbe,
  getInputCommits: () => inputCommits,
  getCommits: () => commits,
  armSubmit() {
    if (pending) throw Error("Submit already armed");
    let resolve;
    let reject;
    const promise = new Promise((r, j) => { resolve = r; reject = j; });
    // Capture the actual click before React or the engine handles it.
    document.querySelector("[data-bench-submit]").addEventListener("click", () => {
      pending.start = performance.now();
    }, {once: true, capture: true});
    pending = {resolve, reject, promise, start: 0};
    this.submitPromise = promise;
  },
  waitForSubmit() {
    return this.submitPromise;
  },
  lastResult: () => submitted,
  textInputs: () => textInputs().length,
};
