// Rebuild with node assets-source/landscape/bake-relief.mjs /path/to/terrarium-tiles
// Input tile coordinates, attribution and coordinate transforms are listed in SOURCES.md.
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const input = process.argv[2];
if (!input) throw new Error("Supply the directory containing the four original Terrarium PNG tiles.");
const output = fileURLToPath(new URL("../../public/assets/landscape/", import.meta.url));
await mkdir(output, { recursive: true });
const size = 512;
const heights = new Float32Array(size * size);
for (let ty = 0; ty < 2; ty++) {
  for (let tx = 0; tx < 2; tx++) {
    const { data, info } = await sharp(path.join(input, `${2430 + tx}-${1706 + ty}.png`))
      .removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
    if (info.width !== 256 || info.height !== 256 || info.channels !== 3) throw new Error("Unexpected tile format");
    for (let row = 0; row < 256; row++) {
      for (let col = 0; col < 256; col++) {
        const i = (row * 256 + col) * 3;
        heights[(row + ty * 256) * size + tx * 256 + col] = 256 * data[i] + data[i + 1] + data[i + 2] / 256 - 32768;
      }
    }
  }
}

const limit = (x, low, high) => Math.max(low, Math.min(x, high));
const height = (x, y) => heights[limit(y, 0, size - 1) * size + limit(x, 0, size - 1)];
const relief = Buffer.alloc(size * size * 4);
const pigment = Buffer.alloc(size * size * 3);
for (let row = 0; row < size; row++) {
  for (let col = 0; col < size; col++) {
    const x = 560 * (col / (size - 1) - 0.38);
    const z = 560 * (row / (size - 1) - 0.42);
    const radius = Math.hypot(x, z);
    const t = limit((radius - 68) / 57, 0, 1);
    const elevation = height(col, row);
    const reliefY = t * t * (3 - 2 * t) * Math.max(0, elevation - 615) * 0.052;
    // Babylon ground UVs start at the south; reverse both the height and colour images.
    const index = (size - 1 - row) * size + col;
    relief[index * 4] = relief[index * 4 + 1] = relief[index * 4 + 2] = Math.round(limit(reliefY / 80, 0, 1) * 255);
    relief[index * 4 + 3] = radius > 64 ? 255 : 0;

    const dx = (height(col + 1, row) - height(col - 1, row)) / 68;
    const dz = (height(col, row + 1) - height(col, row - 1)) / 68;
    const steep = limit(Math.hypot(dx, dz) * 1.3, 0, 1);
    const concavity = [2, 5, 11].reduce((sum, d) => sum + Math.max(0,
      (height(col + d, row) + height(col - d, row) + height(col, row + d) + height(col, row - d)) / 4 - elevation
    ) / d, 0);
    const stone = limit(steep * 0.72 + (elevation - 660) / 1750, 0, 1);
    const shade = limit(1 - concavity * 0.018 + 0.037 * Math.sin(elevation / 34 + col * 0.045), 0.55, 1.08);
    // Display palette and local occlusion only; daytime direction comes from the scene sun.
    [204 - stone * 80, 166 - stone * 76, 124 - stone * 57].forEach((c, channel) => {
      pigment[index * 3 + channel] = Math.round(c * shade);
    });
  }
}
await sharp(relief, { raw: { width: size, height: size, channels: 4 } }).png({ palette: true, colours: 256, dither: 0 }).toFile(path.join(output, "feiran-height.png"));
await sharp(pigment, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 86 }).toFile(path.join(output, "feiran-colour.webp"));

// One small reusable cutout for leaf clusters at the ends of modelled branches.
let seed = 711;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const sprigs = [];
for (let stem = 0; stem < 22; stem++) {
  const baseX = 85 + random() * 80;
  const tipX = 8 + random() * 240;
  const tipY = 7 + random() * 48 + Math.abs(tipX - 124) * 0.12;
  sprigs.push(`<path d="M ${baseX} 124 Q ${tipX} 72 ${tipX} ${tipY}" stroke="#726846" fill="none" stroke-width="1.5"/>`);
  for (let n = 1; n < 15; n++) {
    const t = n / 15;
    const cx = (1 - t) ** 2 * baseX + (1 - (1 - t) ** 2) * tipX;
    const cy = (1 - t) ** 2 * 124 + 2 * (1 - t) * t * 72 + t * t * tipY;
    for (const side of [-1, 1]) {
      const size = 4 + Math.sin(Math.PI * t) * 5 + random() * 2;
      const green = Math.round(68 + random() * 52);
      sprigs.push(`<ellipse cx="${cx + side * size * 0.55}" cy="${cy}" rx="${size}" ry="${size * 0.29}" fill="rgb(${green - 10},${green + 2},${Math.round(green * 0.53)})" transform="rotate(${side * -24} ${cx} ${cy})"/>`);
    }
  }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">${sprigs.join("")}</svg>`;
await sharp(Buffer.from(svg)).png({ palette: true, dither: 0 }).toFile(path.join(output, "dry-leaf-sprig.png"));
