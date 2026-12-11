import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { textureCompress } from "@gltf-transform/functions";
import sharp from "sharp";
import validator from "gltf-validator";

const project = fileURLToPath(new URL("../", import.meta.url));
if (!process.argv[2]) throw new Error("Usage: node tools/compare-ark-texture.mjs <output-directory> [input.glb]");
const directory = resolve(process.argv[2]);
const sourcePath = resolve(process.argv[3] ?? join(project, "public/assets/models/ark_lion_reference_v1.glb"));
const candidatePath = join(directory, "ark-lossless-webp.glb");
if (candidatePath === sourcePath || relative(join(project, "public"), candidatePath).split(/[\\/]/)[0] !== "..") {
  throw new Error("Write the experiment outside public/ and preserve the input asset.");
}
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const sourceBytes = await readFile(sourcePath);
const document = await io.readBinary(sourceBytes);

function accessors(doc) {
  return doc.getRoot().listAccessors().map(accessor => {
    const array = accessor.getArray();
    if (!array) throw new Error("An accessor has no readable data.");
    return { name: accessor.getName(), type: accessor.getType(), componentType: accessor.getComponentType(),
      normalized: accessor.getNormalized(), count: accessor.getCount(),
      sha256: sha256(Buffer.from(array.buffer, array.byteOffset, array.byteLength)) };
  });
}

async function pixels(doc) {
  return Promise.all(doc.getRoot().listTextures().map(async texture => {
    const image = texture.getImage();
    if (!image) throw new Error("An image is missing.");
    const decoded = await sharp(Buffer.from(image)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return { name: texture.getName(), width: decoded.info.width, height: decoded.info.height,
      channels: decoded.info.channels, sha256: sha256(decoded.data) };
  }));
}

async function semantics(doc) {
  // Normalize serialization with the same library on both sides. Image storage
  // and buffer offsets may change; the graph, materials, bindings and values must agree.
  const { json } = await io.writeJSON(doc);
  delete json.buffers;
  delete json.bufferViews;
  delete json.images;
  for (const accessor of json.accessors ?? []) {
    delete accessor.bufferView;
    delete accessor.byteOffset;
  }
  for (const key of ["extensionsUsed", "extensionsRequired"]) {
    if (json[key]) json[key] = json[key].filter(name => name !== "EXT_texture_webp");
  }
  for (const texture of json.textures ?? []) {
    if (texture.extensions?.EXT_texture_webp) {
      texture.source = texture.extensions.EXT_texture_webp.source;
      delete texture.extensions.EXT_texture_webp;
      if (Object.keys(texture.extensions).length === 0) delete texture.extensions;
    }
  }
  return json;
}

const beforeAccessors = accessors(document);
const beforePixels = await pixels(document);
const beforeSemantics = await semantics(document);
await document.transform(textureCompress({ encoder: sharp, targetFormat: "webp", lossless: true,
  nearLossless: false, slots: /^normalTexture$/, formats: /png/ }));
const candidateBytes = await io.writeBinary(document);
const candidate = await io.readBinary(candidateBytes);
const afterAccessors = accessors(candidate);
const afterPixels = await pixels(candidate);
const afterSemantics = await semantics(candidate);
const validation = await validator.validateBytes(candidateBytes, { uri: "ark-lossless-webp.glb", maxIssues: 200 });
const checks = {
  accessorValuesAndTypesIdentical: isDeepStrictEqual(beforeAccessors, afterAccessors),
  decodedRgbaPixelsAndDimensionsIdentical: isDeepStrictEqual(beforePixels, afterPixels),
  sceneMaterialAndTextureBindingsIdentical: isDeepStrictEqual(beforeSemantics, afterSemantics),
  khronosHasZeroErrors: validation.issues.numErrors === 0,
  sourceFileUnchanged: sha256(await readFile(sourcePath)) === sha256(sourceBytes),
};
const report = {
  schemaVersion: 1, measuredAt: new Date().toISOString(),
  experiment: "Lossless PNG to WebP conversion of normal-map texture using glTF Transform and sharp. No resizing or geometry transform.",
  source: { path: sourcePath, bytes: sourceBytes.length, sha256: sha256(sourceBytes) },
  candidate: { path: candidatePath, bytes: candidateBytes.length, sha256: sha256(candidateBytes) },
  bytesSaved: sourceBytes.length - candidateBytes.length,
  percentSaved: 100 * (sourceBytes.length - candidateBytes.length) / sourceBytes.length,
  checks, sourceAccessors: beforeAccessors, candidateAccessors: afterAccessors,
  sourcePixels: beforePixels, candidatePixels: afterPixels,
  limitations: ["Browser rendering and actual device support require a separate visual check.",
    "WebP reduces transfer bytes but does not provide GPU block compression like KTX2."],
};
await mkdir(directory, { recursive: true });
await writeFile(join(directory, "ark-lossless-webp.validation.json"), JSON.stringify(validation, null, 2) + "\n");
await writeFile(join(directory, "ark-lossless-webp.comparison.json"), JSON.stringify(report, null, 2) + "\n");
if (Object.values(checks).some(passed => !passed)) throw new Error("Candidate verification failed. See comparison and validation reports.");
await writeFile(candidatePath, candidateBytes);
console.log(JSON.stringify({ candidate: candidatePath, checks, bytesSaved: report.bytesSaved, percentSaved: report.percentSaved }));
