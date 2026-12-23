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

// The profile card's voice sample: character.json's profile.voiceSample names
// a file under client/src/ (e.g. character/voice-sample.wav). It is optional,
// so it cannot be a static import; copy it beside the worker instead, where
// the page fetches it as ./assets/<file name>. Empty means no sample section.
const character = JSON.parse(
  await readFile(join(import.meta.dir, "../server/src/character.json"), "utf8"),
);
const voiceSample = character.profile?.voiceSample;
if (voiceSample) {
  const srcDir = resolve(import.meta.dir, "src");
  const from = resolve(srcDir, voiceSample);
  if (!from.startsWith(srcDir + sep)) {
    throw new Error(`profile.voiceSample must stay under client/src/: ${voiceSample}`);
  }
  const assets = join(import.meta.dir, "dist/assets");
  await mkdir(assets, { recursive: true });
  await copyFile(from, join(assets, basename(from)));
}
