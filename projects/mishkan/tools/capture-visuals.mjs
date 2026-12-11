import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const baseUrl = process.env.MISHKAN_PREVIEW_URL ?? "http://127.0.0.1:4175";
const outputDirectory = new URL("../output/screenshots/", import.meta.url);
const capturePrefix = process.env.MISHKAN_CAPTURE_PREFIX ?? "";
if (!/^[a-z0-9-]*$/i.test(capturePrefix)) throw new Error("MISHKAN_CAPTURE_PREFIX must contain only letters, numbers or hyphens");
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});

async function capture(name, path, viewport, setup) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: 1,
    isMobile: viewport.width < 760,
    hasTouch: viewport.width < 760,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
    if (message.type() === "warning" && /狮面约柜.*失败/.test(message.text())) errors.push(message.text());
  });
  await page.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
  await page.locator("#loading-screen").waitFor({ state: "hidden", timeout: 35_000 });
  if (setup) await setup(page);
  await page.waitForTimeout(1_800);
  await page.screenshot({ path: new URL(`${capturePrefix}${name}`, outputDirectory).pathname, fullPage: true });
  if (errors.length) throw new Error(`${name}: ${errors.join(" | ")}`);
  await page.close();
}

await capture("historical-overview-v4.png", "/", { width: 1440, height: 900 });
await capture("historical-gate-v4.png", "/?station=gate", { width: 1440, height: 900 });
await capture("historical-veil-v4.png", "/?station=veil", { width: 1440, height: 900 });
await capture("historical-ark-v4.png", "/?station=ark", { width: 1440, height: 900 });
await capture("mobile-compass-v4.png", "/?station=ark", { width: 412, height: 915 });
if (capturePrefix) {
  await capture("ark-claims.png", "/?station=ark", { width: 1440, height: 900 }, async (page) => {
    await page.locator("#btn-note").click();
  });
}

await browser.close();
