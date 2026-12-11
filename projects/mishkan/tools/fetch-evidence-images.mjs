import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const outputDirectory = new URL("../public/assets/evidence/", import.meta.url);
const manifestUrl = new URL("manifest.json", outputDirectory);
// Keep reviewed attribution, dates, and permissions in one source of truth.
// Add or revise sources in this manifest before fetching; never regenerate rights
// from a second hard-coded array that could silently restore outdated claims.
const manifest = JSON.parse(await readFile(manifestUrl, "utf8"));
if (!Array.isArray(manifest.sources)) throw new Error("Missing evidence sources");
const checkOnly = process.argv.includes("--check");

async function fetchWithRetry(url, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { "user-agent": "MishkanResearch/0.1 (educational 3D project)" },
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, attempt * 700));
    }
  }
  throw lastError;
}

await mkdir(outputDirectory, { recursive: true });
const seen = new Set();
for (const source of manifest.sources) {
  if (!/^[a-z0-9-]+$/.test(source.key) || seen.has(source.key)) {
    throw new Error(`Invalid or duplicate evidence key: ${source.key}`);
  }
  seen.add(source.key);
  if (!source.sourceUrl || !source.license || !source.author || !source.publicUse) {
    throw new Error(`Incomplete attribution or rights: ${source.key}`);
  }
  const filename = source.localPath?.replace("./assets/evidence/", "");
  if (!filename || !/^[a-z0-9-]+\.(webp|png)$/.test(filename)) {
    throw new Error(`Invalid local evidence path: ${source.key}`);
  }
  const output = new URL(filename, outputDirectory);
  if (checkOnly || !source.remoteImageUrl) {
    // Local user references are retained, never fetched or overwritten.
    await access(output);
    continue;
  }
  const response = await fetchWithRetry(source.remoteImageUrl);
  const input = Buffer.from(await response.arrayBuffer());
  await sharp(input)
    .rotate()
    .resize({ width: 1400, height: 940, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80, effort: 5 })
    .toFile(fileURLToPath(output));
  process.stdout.write(`fetched ${source.key}\n`);
}

if (checkOnly) {
  process.stdout.write(`checked ${manifest.sources.length} local evidence records; no network or asset writes\n`);
} else {
  manifest.assetsRefreshedAt = new Date().toISOString();
  await writeFile(manifestUrl, `${JSON.stringify(manifest, null, 2)}\n`);
}
