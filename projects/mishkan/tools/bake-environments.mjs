// Start the project's Vite dev server, then run node tools/bake-environments.mjs <dev URL>.
// Uses the installed Babylon build to integrate HDR over roughness levels and encode RGBD.
import { writeFile, rename } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { GetEnvInfo } from "@babylonjs/core/Misc/environmentTextureTools.js";

const url = new URL(process.argv[2] || "http://127.0.0.1:5173");
if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Use the local Vite dev server.");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.route("**/__bake_ibl", route => route.fulfill({ contentType: "text/html", body: "<canvas></canvas>" }));
  await page.goto(new URL("/__bake_ibl", url).href);
  for (const filename of ["goegap", "studio_small_09"]) {
    const base64 = await page.evaluate(async (filename) => {
      const { Engine, Scene, HDRCubeTexture, CreateEnvTextureAsync } = await import("/@id/@babylonjs/core");
      const engine = new Engine(document.querySelector("canvas"));
      const scene = new Scene(engine);
      try {
        const texture = await new Promise((resolve, reject) => {
          const hdr = new HDRCubeTexture(`/assets/hdr/${filename}_1k.hdr`, scene, 128,
            false, true, false, true, () => resolve(hdr), (msg) => reject(new Error(msg)));
        });
        const bytes = await CreateEnvTextureAsync(texture);
        return await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(new Blob([bytes]));
        });
      } finally { engine.dispose(); }
    }, filename);
    const bytes = Buffer.from(base64, "base64");
    const info = GetEnvInfo(bytes);
    if (info?.width !== 128 || info.specular?.mipmaps?.length !== 48 || !info.irradiance) {
      throw new Error("Incomplete environment " + filename);
    }
    const base = new URL(`../public/assets/hdr/${filename}_128.env`, import.meta.url);
    const temp = new URL(base.href + ".tmp");
    await writeFile(temp, bytes);
    await rename(temp, base);
    console.log(filename, bytes.length, "bytes, 6 faces × 8 mip levels");
  }
} finally { await browser.close(); }
