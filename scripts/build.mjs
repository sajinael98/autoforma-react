import { rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));
rmSync(new URL("../dist", import.meta.url), { recursive: true, force: true });
const result = spawnSync(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", "tsconfig.build.json"], {
  cwd: root, stdio: "inherit",
});
if (result.status !== 0) process.exit(result.status ?? 1);

// Retain the previous ESM entry filename for existing consumers.
writeFileSync(new URL("../dist/auto-forma.js", import.meta.url), 'export * from "./index.js";\n');
