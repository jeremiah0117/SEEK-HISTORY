// Original embroidery designs. Draw the large pattern once during authoring.
// The renderer layers a separate, physically scaled CC0 linen scan on top.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const destination = fileURLToPath(new URL("../public/assets/materials/hangings/", import.meta.url));
await mkdir(destination, { recursive: true });
const ink = { blue: "#344e68", indigo: "#2d415c", scarlet: "#9d413a", purple: "#674259", flax: "#dfc89e", umber: "#b89e79" };

function embroidery(veil) {
  const field = veil ? ink.indigo : ink.purple;
  const diamonds = (width, height, x, y, color) =>
    `<path transform="translate(${x} ${y})" d="M0 ${-height} ${width} 0 0 ${height} ${-width} 0Z" fill="${color}"/>`;
  function braid(y, flipped) {
    const pieces = [];
    for (let x = 0; x < 1024; x += 32) {
      pieces.push(diamonds(16, 11, x + 16, 21, ink.flax), diamonds(9, 6, x + 16, 21, ink.purple));
      pieces.push(`<path d="M${x} 42 l16 8 16 -8" fill="none" stroke="${ink.flax}" stroke-width="2"/>`);
    }
    return `<g transform="translate(0 ${y}) scale(1 ${flipped ? -1 : 1})"><rect width="1024" height="73" fill="${ink.scarlet}"/><rect y="3" width="1024" height="3" fill="${ink.flax}"/><rect y="38" width="1024" height="17" fill="${ink.indigo}"/><rect y="60" width="1024" height="2" fill="${ink.flax}"/><rect y="67" width="1024" height="3" fill="${ink.umber}"/>${pieces.join("")}</g>`;
  }
  // A pair of inward-facing winged guardians. The profile and woven borders
  // are original reconstruction art; the text leaves their anatomy unspecified.
  const guardian = `<g id="guardian" transform="translate(4 0)" fill="${ink.flax}">
    <path d="M13 6 Q11 0 14 -7 Q10 -13 12 -17 Q17 -21 19 -14 Q27 -16 30 -8 Q30 -1 33 5 Q42 9 55 11 Q66 13 66 20 Q66 25 61 30 L56 38 L45 38 Q43 34 50 33 L53 26 Q45 24 37 24 Q33 29 24 27 L20 39 L8 39 Q6 35 12 34 L15 24 Q10 18 12 10 Q7 11 4 8 L0 6 L1 2 L6 1 L8 -6 L14 -9Z"/>
    <path d="M58 18 Q79 20 73 5 Q69 -5 76 -7 Q82 -9 80 -3 Q77 -1 75 0 Q83 16 72 22 Q67 26 61 23Z"/>
    <path d="M25 11 Q31 -2 36 -13 Q48 -26 70 -35 Q65 -23 54 -15 Q64 -21 66 -19 Q60 -9 47 -3 Q56 -7 59 -6 Q54 2 41 8 Q48 5 50 7 Q41 16 28 16Z" stroke="${ink.indigo}" stroke-width="2"/>
    <path d="M28 11 Q39 -4 62 -25 M36 7 L49 -4 M9 -2 L14 -4 M18 3 L24 0 M17 9 L23 6 M18 15 L24 12" stroke="${ink.indigo}" fill="none" stroke-width="1.8"/>
    <path d="M10 0h3" stroke="${ink.indigo}" stroke-width="2.6"/>
  </g>`;
  const central = [];
  for (let j = 0; j < 4; j++) {
    for (let i = -1; i <= 4; i++) {
      const cx = 128 + 256 * i + (j % 2) * 128;
      const cy = 196 + j * 203;
      if (veil) {
        central.push(`<g transform="translate(${cx} ${cy})"><use href="#guardian"/><use href="#guardian" transform="scale(-1 1)"/>${diamonds(5, 8, 0, -13, ink.scarlet)}<path d="M-77 44H77" stroke="${ink.umber}" stroke-width="2"/></g>`);
      } else {
        central.push(`<g transform="translate(${cx} ${cy})" fill="none" stroke="${ink.flax}"><path d="M0 -26 l32 26 -32 26 -32 -26Z" stroke-width="3"/><path d="M0 -14 l16 14 -16 14 -16 -14Z" stroke-width="2"/>${diamonds(5, 5, 0, 0, ink.flax)}</g>`);
      }
      central.push(diamonds(3, 6, cx + 127, cy + 8, ink.umber));
    }
  }
  const stripes = [];
  for (const x of [24, 994]) {
    stripes.push(`<rect x="${x-12}" width="25" height="1024" fill="${ink.blue}"/><rect x="${x-8}" width="3" height="1024" fill="${ink.flax}"/><rect x="${x+5}" width="2" height="1024" fill="${ink.flax}"/>`);
  }
  const slubs = [];
  for (let i = 0; i < 400; i++) {
    // Deterministic irregular warp/weft streaks reproduce dye variation in the design.
    const x = (i * 379) % 1024, y = (i * 163) % 1024;
    slubs.push(`<path d="M${x} ${y}h${3 + i % 18}" stroke="${i % 2 ? "#fff4d7" : "#260e0d"}" opacity=".07"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1024" height="1024"><defs>${guardian}</defs><rect width="1024" height="1024" fill="${field}"/><rect x="80" width="864" height="1024" fill="${veil ? ink.blue : ink.scarlet}" opacity=".40"/>${central.join("")}${stripes.join("")}${braid(13, false)}${braid(1011, true)}${slubs.join("")}</svg>`.replace(/<use href=/g, "<use xlink:href=");
}

for (const [name, veil] of [["embroidered-screen", false], ["woven-veil", true]]) {
  const { data, info } = await sharp(Buffer.from(embroidery(veil))).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const warp = Array.from({ length: info.width }, (_, x) => 0.024 * Math.sin(x * 1.73) + 0.012 * Math.sin(x * 0.25));
  for (let y = 0; y < info.height; y++) {
    const weft = 0.022 * Math.sin(y * 2.03) + 0.012 * Math.cos(y * 0.14);
    for (let x = 0; x < info.width; x++) {
      const pooling = 0.025 * Math.sin(6 * Math.PI * x / info.width + 1.1 * Math.sin(y * 0.018));
      const fiber = 1 + warp[x] + weft + pooling;
      const pixel = (x + info.width * y) * info.channels;
      for (let c = 0; c < info.channels; c++) data[pixel + c] = Math.min(255, Math.round(data[pixel + c] * fiber));
    }
  }
  await sharp(data, { raw: info }).webp({ quality: 91 }).toFile(`${destination}/${name}.webp`);
}
