import { expect, test } from "@playwright/test";
import sharp from "sharp";

async function expectRenderedPixels(page: import("@playwright/test").Page): Promise<void> {
  await page.waitForTimeout(650);
  const screenshot = await page.locator("canvas").screenshot({ animations: "disabled" });
  const { data, info } = await sharp(screenshot)
    .resize(80, 50, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const values: number[] = [];
  const buckets = new Set<string>();
  for (let index = 0; index < data.length; index += info.channels) {
    const red = data[index];
    const green = data[index + 1];
    const blue = data[index + 2];
    values.push(red * 0.2126 + green * 0.7152 + blue * 0.0722);
    buckets.add(`${red >> 4}-${green >> 4}-${blue >> 4}`);
  }
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  const stats = { mean, deviation: Math.sqrt(variance), colorBuckets: buckets.size };
  expect(stats.mean).toBeGreaterThan(20);
  expect(stats.deviation).toBeGreaterThan(8);
  expect(stats.colorBuckets).toBeGreaterThan(24);
}

test("desktop scene renders and tour works", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "desktop-only assertions");
  const errors: string[] = [];
  const loadedModels = new Set<string>();
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.ok() && response.url().endsWith(".glb")) loadedModels.add(new URL(response.url()).pathname);
  });
  await page.goto("/");
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator("#runtime-label")).toContainText("实时渲染");
  await expect(page.locator("#compass-widget")).toBeVisible();
  await expect(page.locator("#compass-heading")).toContainText("朝向");
  expect([...loadedModels]).toEqual(expect.arrayContaining([
    "/assets/models/tabernacle_shell.glb",
    "/assets/models/rock_09.glb",
    "/assets/models/ark_lion_reference_v1.glb",
  ]));
  await expectRenderedPixels(page);
  await page.locator("#btn-start").click();
  await expect(page.locator("#tour-panel")).toHaveClass(/is-open/);
  await expect(page.locator("#tour-title")).toHaveText("外院与帷子");
  await expect(page.locator("#source-card")).toBeVisible({ timeout: 5_000 });
  await expect(page.locator("#source-title")).toHaveText("西南西奈：山地与沙漠交界");
  await expect.poll(() => page.locator("#source-image").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.locator("#btn-next").click();
  await expect(page.locator("#tour-title")).toHaveText("东面院门");
  await expect(page.locator("#source-title")).toHaveText("亭纳出土红蓝条带染色织物", { timeout: 5_000 });
  await page.locator("#btn-compass").click();
  await expect(page.locator("#compass-widget")).toBeHidden();
  await page.keyboard.press("g");
  await expect(page.locator("#compass-widget")).toBeVisible();
  await page.locator("#btn-cutaway").click();
  await expect(page.locator("#btn-cutaway")).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("ark station separates the user lion design from historical box-craft evidence", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "desktop-only assertions");
  await page.goto("/?station=ark");
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await expect(page.locator("#tour-title")).toHaveText("约柜与施恩座");
  await expect(page.locator("canvas")).toHaveAttribute("data-ark-asset", "authored-ready");
  await expect(page.locator("#tour-tier")).toContainText("模型含推断/待修");
  await expect(page.locator("#compass-heading")).toContainText("270°", { timeout: 5000 });
  await page.locator("#btn-note").click();
  await expect(page.locator("#btn-note")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('[data-claim-id="ark.cover-dimensions"]')).toContainText("2.5 肘");
  await expect(page.locator('[data-claim-id="ark.axis"]')).toContainText("工程暂定");
  await expect(page.locator('[data-claim-id="ark.material"]')).toHaveAttribute("data-implementation", "partial");
  await page.locator("#btn-note").click();
  await expect(page.locator("#source-title")).toHaveText("用户指定的狮面约柜设计参考");
  await expect(page.locator("#source-card")).toHaveAttribute("data-kind", "design-reference");
  await expect(page.locator("#source-kind")).toContainText("T3 用户设计参考");
  await expect(page.locator("#source-link")).toHaveText("查看设计原图 ↗");
  await expect(page.locator("#source-link")).toHaveAttribute("href", "./assets/evidence/user-ark-lion-reference.png");
  await expect.poll(() => page.locator("#source-image").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.locator("#btn-source-detail").click();
  await expect(page.locator("#source-dialog-caution")).toContainText("经文未指定这里的基路伯为狮面");
  await expect(page.locator("#source-dialog-related")).toBeVisible();
  await expect(page.locator("#source-related-title")).toContainText("沙布提箱与陪葬俑");
  await expect.poll(() => page.locator("#source-related-image").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expectRenderedPixels(page);
});

test("mobile scene uses a touch-safe layout", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "mobile-only assertions");
  await page.goto("/?station=menorah");
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await expect(page.locator("#tour-panel")).toHaveClass(/is-open/);
  await expect(page.locator("#tour-title")).toHaveText("金灯台");
  await expect(page.locator("#source-card")).toBeVisible({ timeout: 5_000 });
  await expect(page.locator("#source-title")).toHaveText("提多拱门的圣殿器物浮雕");
  await page.locator("#btn-source-detail").click();
  await expect(page.locator("#source-dialog")).toBeVisible();
  await expect(page.locator("#source-dialog-caution")).toContainText("晚一千年以上");
  await page.locator("#btn-close-source").click();
  await expectRenderedPixels(page);
  const panel = await page.locator("#tour-panel").boundingBox();
  const sourceCard = await page.locator("#source-card").boundingBox();
  const viewport = page.viewportSize();
  expect(panel).not.toBeNull();
  expect(sourceCard).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(panel!.width).toBeLessThanOrEqual(viewport!.width + 1);
  expect(sourceCard!.x).toBeGreaterThanOrEqual(0);
  expect(sourceCard!.x + sourceCard!.width).toBeLessThanOrEqual(viewport!.width + 1);
  expect(sourceCard!.y + sourceCard!.height).toBeLessThanOrEqual(panel!.y + 1);
});

test("mobile Ark exposes per-attribute evidence without overflowing the viewport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "mobile-only assertions");
  await page.goto("/?station=ark");
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await expect(page.locator("canvas")).toHaveAttribute("data-ark-asset", "authored-ready");
  await expectRenderedPixels(page);
  await page.locator("#btn-note").click();
  await expect(page.locator("#tour-note")).toBeVisible();
  const axisClaim = page.locator('[data-claim-id="ark.axis"]');
  await axisClaim.scrollIntoViewIfNeeded();
  await expect(axisClaim).toContainText("不能标为经文唯一正确方向");
  const bounds = await axisClaim.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.locator("#btn-note").click();
  await expect(page.locator("#tour-note")).toBeHidden();
  await expect(page.locator("#btn-note")).toHaveAttribute("aria-expanded", "false");
});

test("a failed Ark request remains usable and visibly identifies the old fallback", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "desktop fault injection");
  await page.route("**/ark_lion_reference_v1.glb", (route) => route.abort("failed"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?station=ark");
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await expect(page.locator("canvas")).toHaveAttribute("data-ark-asset", "procedural-fallback");
  await expect(page.locator("#runtime-label")).toContainText("约柜模型未加载（旧模型）");
  await expectRenderedPixels(page);
  await expect(page.locator("#tour-title")).toHaveText("约柜与施恩座");
  await page.locator("#btn-next").click();
  await expect(page.locator("#tour-title")).toHaveText("四重罩棚");
});

test("a visitor can start at the east gate and return from the Ark display to the tour", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "desktop inputs");
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#btn-walk").click();
  await expect(page.locator("canvas")).toHaveAttribute("data-visit-mode", "walk");
  await expect(page.locator("#compass-heading")).toContainText("270°");
  await page.keyboard.down("w");
  try {
    await expect(page.locator("#source-title")).toContainText("亭纳", { timeout: 8000 });
  } finally {
    await page.keyboard.up("w");
  }
  await page.locator("#btn-source-detail").click();
  await expect(page.locator("#source-dialog-scripture")).toContainText("27:16");
  await page.keyboard.press("Escape");
  await expect(page.locator("#source-dialog")).toBeHidden();
  await expect(page.locator("#walk-guide")).toBeVisible();
  await page.locator("#btn-leave-walk").click();
  await page.getByRole("button", { name: "10. 约柜与施恩座", exact: true }).click();
  await page.locator("#btn-tour-exhibit").click();
  await expect(page).toHaveURL(/view=exhibit/);
  await page.locator("#btn-exhibit-comparison").click();
  await expect(page.locator("#source-related-title")).toBeInViewport();
  await page.locator("#btn-close-source").click();
  await page.locator("#btn-exhibit-reset").click();
  await page.locator("#btn-exhibit-return").click();
  await expect(page.locator("#tour-title")).toHaveText("约柜与施恩座");
  await expect(page).toHaveURL(/station=ark/);
  expect(errors).toEqual([]);
});

test("the mobile exhibit works from its direct link and keeps the source controls reachable", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "portrait touch layout");
  await page.goto("/?view=exhibit");
  await expect(page.locator("#exhibit-hud")).toBeVisible({ timeout: 35000 });
  await expect(page.locator("canvas")).toHaveAttribute("data-ark-asset", "authored-ready");
  await page.locator("#btn-exhibit-comparison").tap();
  await expect(page.locator("#source-related-title")).toBeInViewport();
  await expect(page.locator("#btn-close-source")).toBeInViewport();
  await page.locator("#btn-close-source").tap();
  await page.locator("#btn-exhibit-return").tap();
  await page.locator("#btn-walk").tap();
  await expect(page.locator("#walk-stick")).toBeInViewport();
});
