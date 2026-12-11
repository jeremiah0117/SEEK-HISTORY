import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root));
const output = new URL('output/research-2026-12-01/', root);
const modelPath = process.argv[2] || 'output/research-2026-12-01/ark-lossless-webp.glb';
const [template, bundle, license, model, comparison] = await Promise.all([
  read('resources/web3d/standalone/template.html'),
  read('resources/web3d/standalone/vendor/model-viewer-4.4.0.min.js'),
  read('resources/web3d/standalone/vendor/LICENSE-model-viewer.txt'),
  read(modelPath), read('public/assets/evidence/painted-wood-box.webp'),
]);

// The model must be self-contained, so external buffers and textures cannot leak
// into a supposedly offline delivery. The viewer embeds its neutral studio IBL.
const json = JSON.parse(model.subarray(20, 20 + model.readUInt32LE(12)).toString());
for (const resource of [...(json.buffers || []), ...(json.images || [])]) {
  if (resource.uri && !resource.uri.startsWith('data:')) throw new Error('External GLB dependency: ' + resource.uri);
}
const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const replacements = {
  '__VIEWER_BUNDLE__': bundle.toString().replace(/\/\/# sourceMappingURL=.*$/gm, '').replace(/<\/script/gi, '<\\/script'),
  '__MODEL__': model.toString('base64'),
  '__COMPARISON__': 'data:image/webp;base64,' + comparison.toString('base64'),
  '__LICENSE__': escapeHtml(license.toString()),
};
let html = template.toString();
for (const [token, value] of Object.entries(replacements)) html = html.replace(token, () => value);
await mkdir(output, { recursive: true });
await writeFile(new URL('ark-offline.html', output), html);
const bytes = Buffer.from(html);
const report = {
  generated: '2026-12-01', modelSource: modelPath,
  modelSha256: createHash('sha256').update(model).digest('hex'),
  htmlSha256: createHash('sha256').update(bytes).digest('hex'),
  bytes: bytes.length, gzipBytes: gzipSync(bytes, { level: 9 }).length,
  bundleBytes: bundle.length, modelBytes: model.length,
  modelExtensions: json.extensionsUsed || [],
  lighting: 'model-viewer built-in neutral studio IBL',
};
await writeFile(new URL('ark-offline-size.json', output), JSON.stringify(report, null, 2) + '\n');
console.log(fileURLToPath(new URL('ark-offline.html', output)));
console.log(report);
