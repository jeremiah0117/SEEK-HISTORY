import { expect, test } from "@playwright/test";
import { AdaptiveQuality } from "../src/adaptive-quality";
import type { QualityLevel } from "../src/config";

function runSamples(controller: AdaptiveQuality, start: number, end: number, quality: QualityLevel, fps = 12, visible = true) {
  const changes: { at: number; quality: QualityLevel }[] = [];
  for (let now = start; now <= end; now += 700) {
    const next = controller.sample(now, fps, visible, quality);
    if (next) { quality = next; changes.push({ at: now, quality }); }
  }
  return changes;
}

test("slow rendering gets a warmup, then lowers one profile at a time without upgrading", () => {
  const controller = new AdaptiveQuality(0);
  const changes = runSamples(controller, 0, 40_000, "high");
  expect(changes.map(change => change.quality)).toEqual(["balanced", "mobile"]);
  expect(changes[0].at).toBeGreaterThanOrEqual(16_000);
  expect(changes[1].at - changes[0].at).toBeGreaterThanOrEqual(16_000);
  expect(runSamples(controller, 40_600, 90_000, "mobile", 120)).toEqual([]);
});

test("a brief dip or a recovered frame rate does not cause a downgrade", () => {
  const controller = new AdaptiveQuality(0);
  expect(runSamples(controller, 0, 11_900, "high", 60)).toEqual([]);
  expect(runSamples(controller, 12_600, 14_700, "high", 12)).toEqual([]);
  expect(controller.sample(15_400, 60, true, "high")).toBeNull();
  expect(runSamples(controller, 16_100, 19_600, "high", 12)).toEqual([]);
  expect(controller.sample(20_300, 12, true, "high")).toBe("balanced");
});

test("background time and a suspended timer cannot be counted as poor rendering", () => {
  const controller = new AdaptiveQuality(0);
  expect(runSamples(controller, 0, 19_600, "high", 5, false)).toEqual([]);
  controller.reset(20_000); // visibilitychange restarts the warmup in the host.
  expect(runSamples(controller, 20_000, 31_900, "high", 5)).toEqual([]);
  expect(controller.sample(40_000, 5, true, "high")).toBeNull(); // long timer gap
  expect(runSamples(controller, 40_700, 51_900, "high", 5)).toEqual([]);
});

test("manual selection disables automatic changes even after visibility resets", () => {
  const controller = new AdaptiveQuality(0);
  runSamples(controller, 0, 14_700, "high");
  controller.disable(15_000);
  controller.reset(30_000);
  expect(runSamples(controller, 30_000, 90_000, "high", 3)).toEqual([]);
});

test("an externally changed profile starts a new warmup and invalid FPS is ignored", () => {
  const controller = new AdaptiveQuality(0);
  expect(runSamples(controller, 0, 14_700, "high")).toEqual([]);
  expect(runSamples(controller, 15_400, 27_300, "balanced")).toEqual([]);
  expect(controller.sample(28_000, Number.NaN, true, "balanced")).toBeNull();
  expect(runSamples(controller, 28_700, 39_900, "balanced")).toEqual([]);
});
