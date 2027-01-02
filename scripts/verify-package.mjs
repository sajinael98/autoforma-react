import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const tarball = process.argv[2] && resolve(process.argv[2]);
if (!tarball) throw new Error("Usage: node scripts/verify-package.mjs <package.tgz>");
const root = mkdtempSync(join(tmpdir(), "autoforma-consumer-"));
try {
  const entries = execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" }).trim().split("\n");
  const allowed = /^package\/(dist\/.*|package\.json|README\.md|LICENSE|CHANGELOG\.md|MIGRATION\.md|RELEASE\.md|ARCHITECTURE\.md)$/;
  if (entries.some(entry => !allowed.test(entry))) throw new Error("Unexpected file in npm tarball");
  for (const entry of ["package/dist/auto-forma.js", "package/dist/index.d.ts", "package/package.json"]) {
    if (!entries.includes(entry)) throw new Error("Missing package entry: " + entry);
  }
  const target = join(root, "node_modules", "autoforma-react");
  mkdirSync(target, { recursive: true });
  execFileSync("tar", ["-xzf", tarball, "-C", target, "--strip-components=1"]);
  for (const name of ["react", "react-dom", "react-hook-form"]) {
    symlinkSync(dirname(require.resolve(name + "/package.json")), join(root, "node_modules", name), "dir");
  }
  writeFileSync(join(root, "package.json"), JSON.stringify({ type: "module", private: true }));
  writeFileSync(join(root, "smoke.mjs"), `
    import assert from "node:assert/strict";
    import React from "react";
    import { renderToString } from "react-dom/server";
    import { createAutoForma, compileSchema } from "autoforma-react";
    assert.equal(typeof compileSchema, "function");
    const model = createAutoForma();
    const schema = model.defineSchema([{ type: "text", name: "name", label: "Name", initialValue: "External consumer" }]);
    const html = renderToString(React.createElement(model.Form, { schema, onSubmit() {} }));
    assert.match(html, /External consumer/);
    console.log("Packed ESM entry renders in a separate consumer");
  `);
  execFileSync(process.execPath, [join(root, "smoke.mjs")], { cwd: root, stdio: "inherit" });
  console.log("Package file allowlist passed:", entries.length, "files");
} finally {
  rmSync(root, { recursive: true, force: true });
}
