import { build } from "vite";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const root = fileURLToPath(new URL(".", import.meta.url));
const engines = ["autoforma", "rhf", "rjsf", "formily", "survey"];
const selected = process.env.BENCH_ENGINES?.split(",") || engines;
const baselineDist = process.env.BENCH_BASELINE_DIST;
const sizes = {};
const profile = process.env.BENCH_PROFILE === "1";
const output = path.join(root, profile ? "dist-profile" : "dist");
async function walk(directory) {
  const files = await readdir(directory,{withFileTypes:true});
  return (await Promise.all(files.map(file=>file.isDirectory()?walk(path.join(directory,file.name)):[path.join(directory,file.name)]))).flat();
}
for (const engine of selected) {
  const isBaseline = engine === "autoforma-before";
  if (isBaseline && !baselineDist) throw new Error("BENCH_BASELINE_DIST is required for autoforma-before");
  if (!isBaseline && !engines.includes(engine)) throw new Error("Unknown engine: "+engine);
  const adapter = isBaseline ? "autoforma" : engine;
  const outDir = path.join(output,engine);
  await build({
    root, configFile:false, base:"./",
    plugins: profile ? [{name:"benchmark-profile-entry",transformIndexHtml:{order:"pre",handler: html=>html.replace('/main.jsx','/profile-main.jsx')}}] : [],
    resolve: {
      alias: {
        "@benchmark/adapter": path.join(root,"adapters",adapter+".jsx"),
        "autoforma-react": isBaseline ? path.resolve(baselineDist,"auto-forma.js") : path.resolve(root,"../dist/auto-forma.js"),
        ...(profile ? {"react-dom/client": path.join(root,"node_modules/react-dom/profiling.js")} : {}),
      },
      dedupe:["react","react-dom","react-hook-form","react-is"],
    },
    define:{ __BENCH_PROFILE__: JSON.stringify(profile) },
    esbuild:{jsx:"automatic"},
    build:{outDir,emptyOutDir:true,minify:true,sourcemap:false,reportCompressedSize:false},
  });
  const files=(await walk(outDir)).filter(file=>/\.(js|css)$/.test(file));
  let js=0,css=0,jsRaw=0,cssRaw=0;
  for(const file of files){
    const data=await readFile(file), zipped=gzipSync(data,{level:9}).byteLength;
    if(file.endsWith(".js")){js+=zipped;jsRaw+=data.byteLength;}else{css+=zipped;cssRaw+=data.byteLength;}
  }
  sizes[engine]={jsGzipBytes:js,cssGzipBytes:css,jsBytes:jsRaw,cssBytes:cssRaw};
  console.log("BUNDLE",engine,sizes[engine]);
}
await mkdir(output,{recursive:true});
await writeFile(path.join(output,"bundles.json"),JSON.stringify(sizes,null,2)+"\n");
