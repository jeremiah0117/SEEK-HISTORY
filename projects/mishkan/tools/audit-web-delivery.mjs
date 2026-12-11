import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";

const project = fileURLToPath(new URL("../", import.meta.url));
const destination = process.argv[2];
if (!destination) throw new Error("Usage: node tools/audit-web-delivery.mjs <report.json>");

async function inventory(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(entries.map(async entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return inventory(path);
    if (!entry.isFile()) return [];
    const bytes = await readFile(path);
    return [{ path: relative(project, path), bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex") }];
  }));
  return groups.flat().sort((a, b) => a.path.localeCompare(b.path));
}

function summarize(files) {
  const extensions = {};
  for (const file of files) {
    const extension = extname(file.path);
    extensions[extension] = (extensions[extension] ?? 0) + file.bytes;
  }
  return { fileCount: files.length, bytes: files.reduce((sum, file) => sum + file.bytes, 0), extensions };
}

const [publicFiles, distributionFiles, html, packageText] = await Promise.all([
  inventory(join(project, "public")), inventory(join(project, "dist")),
  readFile(join(project, "dist/index.html"), "utf8"), readFile(join(project, "package.json"), "utf8"),
]);
const preloads = [...html.matchAll(/<link\b[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)].map(match => match[1]);
const entries = [...html.matchAll(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/g)].map(match => match[1]);
const scriptPaths = [...new Set([...entries, ...preloads])];
const scripts = await Promise.all(scriptPaths.map(async path => {
  const bytes = await readFile(resolve(project, "dist", path));
  return { path, bytes: bytes.length, gzipBytes: gzipSync(bytes, { level: 9 }).length };
}));
const models = await Promise.all(publicFiles.filter(file => extname(file.path) === ".glb").map(async file => {
  const bytes = await readFile(join(project, file.path));
  if (bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(16) !== 0x4e4f534a) {
    throw new Error(`Unexpected GLB header in ${file.path}`);
  }
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const triangles = (json.meshes ?? []).reduce((sum, mesh) => sum + mesh.primitives.reduce((count, primitive) => {
    if ((primitive.mode ?? 4) !== 4) return count;
    const accessor = primitive.indices ?? primitive.attributes.POSITION;
    return count + json.accessors[accessor].count / 3;
  }, 0), 0);
  return { ...file, meshes: json.meshes?.length ?? 0, nodes: json.nodes?.length ?? 0,
    uniqueGeometryTriangles: triangles, extensionsUsed: json.extensionsUsed ?? [],
    extensionsRequired: json.extensionsRequired ?? [],
    embeddedImages: (json.images ?? []).map(image => ({ mimeType: image.mimeType,
      bytes: image.bufferView === undefined ? null : json.bufferViews[image.bufferView].byteLength })) };
}));

const report = {
  schemaVersion: 1, measuredAt: new Date().toISOString(), project,
  measurement: "Files on disk and independent level-9 gzip. Browser traffic, frame rate, and server compression were not measured.",
  dependencies: JSON.parse(packageText).dependencies,
  distribution: summarize(distributionFiles), publicAssets: summarize(publicFiles),
  entryScripts: entries, modulePreloadCount: preloads.length,
  entryAndPreloads: { files: scripts, bytes: scripts.reduce((sum, file) => sum + file.bytes, 0),
    gzipBytes: scripts.reduce((sum, file) => sum + file.gzipBytes, 0) },
  models, publicFiles,
  notes: ["Source maps contribute to disk size and usually do not load during a normal visit.",
    "Unique geometry triangle counts do not include scene instances.",
    "Single-file offline delivery requires bundling module imports and assets, including any decoder dependencies."],
};
const output = resolve(destination);
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(report, null, 2) + "\n");
console.log(`Wrote ${output}`);
