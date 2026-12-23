// Client bundle for the space, plus the ears worker.
//
// buildClient() is the SDK's own build of the page (one JS bundle). The ears
// worker (src/core/ears.worker.ts) is bundled separately afterwards into
// dist/assets/ears.worker.data: the staged client must contain exactly one JS
// bundle, so the worker ships as a data file that the page fetches and starts
// from a Blob URL. chibi-asr's wasm is inlined as base64, so the Blob worker
// needs no other file.
import { copyFile, mkdir, readFile } from "node:fs/promises";
import { basename, join, resolve, sep } from "node:path";
import { buildClient } from "@hatch/space-sdk/build";

await buildClient();

const wasmBase64 = {
  name: "wasm-base64",
  setup(build) {
    build.onLoad({ filter: /\.wasm$/ }, async (args) => ({
      contents: `export default ${JSON.stringify((await readFile(args.path)).toString("base64"))};`,
      loader: "js",
    }));
  },
};

const workers = await Bun.build({
  entrypoints: [`${import.meta.dir}/src/core/ears.worker.ts`],
  outdir: `${import.meta.dir}/dist/assets`,
  target: "browser",
  minify: true,
  naming: { entry: "[name].data", asset: "[name]-[hash].[ext]", chunk: "[name]-[hash].[ext]" },
  plugins: [wasmBase64],
});
if (!workers.success) {
  for (const log of workers.logs) console.error(log.message);
  throw new Error("ears worker bundle failed");
}

// Optional per-character files named in character.json: the profile card's
// voice sample (profile.voiceSample) and the closed-eye differential the
// portrait blinks with (faces.blink). Each is a path under client/src/
// (e.g. character/voice-sample.wav, character/faces/blink.webp). They are
// optional, so they cannot be static imports; copy them beside the worker
// instead, where the page fetches them as ./assets/<file name>. Empty or
// missing means the feature stays off.
const character = JSON.parse(
  await readFile(join(import.meta.dir, "../server/src/character.json"), "utf8"),
);
const optionalAssets = [
  ["profile.voiceSample", character.profile?.voiceSample],
  ["faces.blink", character.faces?.blink],
];
const copied = new Set();
for (const [field, path] of optionalAssets) {
  if (!path) continue;
  const srcDir = resolve(import.meta.dir, "src");
  const from = resolve(srcDir, path);
  if (!from.startsWith(srcDir + sep)) {
    throw new Error(`${field} must stay under client/src/: ${path}`);
  }
  const name = basename(from);
  if (copied.has(name)) {
    throw new Error(`${field} would overwrite another optional asset in dist/assets/: ${name}`);
  }
  copied.add(name);
  const assets = join(import.meta.dir, "dist/assets");
  await mkdir(assets, { recursive: true });
  await copyFile(from, join(assets, name));
}
