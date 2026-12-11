import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

async function capture(page: Page, info: TestInfo, name: string) {
  if (name.startsWith("ark-")) await expect(page.locator("canvas")).toHaveAttribute("data-exhibit-ready", "true");
  // Capture after the selected camera has reached a rendered frame.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const directory = path.resolve("output/session-2026-12-11", process.env.MISHKAN_TEST_URL ? "online" : ".");
  await mkdir(directory, { recursive: true });
  const file = path.join(directory, `${info.project.name}-${name}.png`);
  await page.screenshot({ path: file, animations: "disabled" });
  await info.attach(name, { path: file, contentType: "image/png" });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("directory offers named stations, preserves visits and jumps to the selected view", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await page.locator("#btn-directory").click();
  await expect(page.getByRole("dialog", { name: "选择下一处发现" })).toBeVisible();
  await expect(page.locator("[data-directory-station]")).toHaveCount(12);
  await expect(page.locator("#visit-progress")).toHaveText("本次已看 0 / 12");
  await expect(page.locator(".orientation-map")).toContainText("非按比例平面图");
  const box = await page.locator("#directory-dialog").boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await capture(page, info, "directory");

  await page.locator('[data-directory-station="menorah"]').click();
  await expect(page.locator("#directory-dialog")).toBeHidden();
  await expect(page).toHaveURL(/station=menorah/);
  await expect(page.locator("#tour-title")).toHaveText("金灯台");
  await page.reload();
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await page.locator("#btn-directory").click();
  await expect(page.locator("#visit-progress")).toHaveText("本次已看 1 / 12");
  await expect(page.locator('[data-directory-station="menorah"]')).toHaveAttribute("aria-current", "location");
  await page.locator('[data-map-station="gate"]').click();
  await expect(page.locator("#tour-title")).toHaveText("东面院门");
  await expect(page).toHaveURL(/station=gate/);
  expect(errors).toEqual([]);
});

test("focus mode removes obstructing UI and restores the same station without trapping input", async ({ page }, info) => {
  await page.goto("/?station=ark");
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await page.locator("#btn-focus").click();
  await expect(page.locator("body")).toHaveAttribute("data-focus", "true");
  await expect(page.locator("#tour-panel")).toBeHidden();
  await expect(page.locator("#station-rail")).toBeHidden();
  await expect(page.locator(".topbar")).toHaveAttribute("inert", "");
  await expect(page.locator("#btn-restore-ui")).toBeInViewport();
  await capture(page, info, "focused-ark");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-focus", "false");
  await expect(page.locator("#tour-title")).toHaveText("约柜与施恩座");
  await expect(page.locator("#tour-panel")).toBeVisible();
  await expect(page).toHaveURL(/station=ark/);
  await expect(page.locator(".topbar")).not.toHaveAttribute("inert", "");

  await page.keyboard.press("m");
  await expect(page.locator("#directory-dialog")).toBeVisible();
  await page.keyboard.press("h");
  await expect(page.locator("body")).toHaveAttribute("data-focus", "false");
  await expect(page.locator("#directory-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#directory-dialog")).toBeHidden();
  await page.keyboard.press("h");
  await expect(page.locator("#btn-restore-ui")).toBeVisible();
  await page.locator("#btn-restore-ui").click();
  await expect(page.locator("#tour-panel")).toBeVisible();
});

test("Ark detail cameras expose evidence boundaries and reset to the whole object", async ({ page }, info) => {
  await page.goto("/?view=exhibit");
  await expect(page.locator("#exhibit-hud")).toBeVisible({ timeout: 35_000 });
  await expect(page.locator("canvas")).toHaveAttribute("data-ark-asset", "authored-ready");
  for (const detail of ["overall", "mercy", "rings", "lion"] as const) {
    const button = page.locator(`[data-ark-detail="${detail}"]`);
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("canvas")).toHaveAttribute("data-ark-view", detail);
    await expect(button).toBeInViewport();
    await capture(page, info, `ark-${detail}`);
  }
  await expect(page.locator("#exhibit-detail-caption")).toContainText("经文未指定");
  await page.locator("#btn-exhibit-reset").click();
  await expect(page.locator("canvas")).toHaveAttribute("data-ark-view", "overall");
  await expect(page.locator('[data-ark-detail="overall"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#exhibit-detail-caption")).toContainText("5:3:3");
  await page.locator("#btn-directory").click();
  await expect(page.locator("#directory-current")).toHaveText("当前 · 约柜与施恩座");
});

test("walk focus retains touch movement and directory dismissal resumes the visit", async ({ page }, info) => {
  await page.goto("/?view=walk");
  await expect(page.locator("#walk-guide")).toBeVisible({ timeout: 35_000 });
  await page.locator("#btn-directory").click();
  await expect(page.locator("#directory-dialog")).toBeVisible();
  await page.locator("#btn-close-directory").click();
  await expect(page.locator("canvas")).toHaveAttribute("data-visit-mode", "walk");
  await page.locator("#btn-focus").click();
  await expect(page.locator("#walk-guide")).toBeHidden();
  if (info.project.name === "mobile-chromium") await expect(page.locator("#walk-stick")).toBeInViewport();
  await page.locator("#btn-restore-ui").click();
  await expect(page.locator("#walk-guide")).toBeVisible();
  await expect(page).toHaveURL(/view=walk/);
});

test("manual quality selection takes control from the automatic profile and survives reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-quality-mode", "auto");
  const before = await canvas.getAttribute("data-quality-level");
  const next = before === "high" ? "balanced" : before === "balanced" ? "mobile" : "high";
  await page.locator("#btn-quality").click();
  await expect(canvas).toHaveAttribute("data-quality-mode", "manual");
  await expect(canvas).toHaveAttribute("data-quality-level", next);
  await expect(page.locator("#btn-quality")).toHaveAttribute("title", /不再自动调整/);
  await page.reload();
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await expect(canvas).toHaveAttribute("data-quality-mode", "manual");
  await expect(canvas).toHaveAttribute("data-quality-level", next);
  if (next !== "mobile") await expect(canvas).toHaveAttribute("data-rock-asset", "authored-ready");
});
