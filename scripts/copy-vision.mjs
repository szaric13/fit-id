/**
 * Copies the pose detection program from its package into /public, so that
 * browsers load it from FIT ID and not from another company. Runs before
 * `dev` and `build`. The folder carries the version, because browsers keep
 * these files for a year.
 *
 * Stay below version 1.0 of the package: from there on it reports usage to
 * Google, which would need the agreement of every visitor.
 */
import { cp, readFile, rm } from "node:fs/promises";

const source = new URL(
  "../node_modules/@mediapipe/tasks-vision/",
  import.meta.url,
);
const target = new URL("../public/vision/wasm/", import.meta.url);

const { version } = JSON.parse(
  await readFile(new URL("package.json", source), "utf8"),
);
await rm(target, { recursive: true, force: true });
for (const file of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  await cp(
    new URL(`wasm/${file}`, source),
    new URL(`${version}/${file}`, target),
  );
}
