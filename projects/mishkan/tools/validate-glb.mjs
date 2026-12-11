import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import validator from "gltf-validator";

const input = process.argv[2];
const output = process.argv[3];
if (!input || !output) {
  throw new Error("Usage: node tools/validate-glb.mjs <input.glb> <report.json>");
}

const bytes = new Uint8Array(await readFile(input));
const report = await validator.validateBytes(bytes, {
  uri: path.basename(input),
  maxIssues: 200,
  externalResourceFunction: async () => new Uint8Array(),
});

await writeFile(output, `${JSON.stringify(report, null, 2)}\n`);
if (report.issues.numErrors > 0) {
  throw new Error(`glTF validation failed with ${report.issues.numErrors} error(s)`);
}
console.log(`VALID_GLTF errors=${report.issues.numErrors} warnings=${report.issues.numWarnings} infos=${report.issues.numInfos}`);
