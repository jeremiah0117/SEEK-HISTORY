import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { NPC_COURTYARD_EXCLUSION } from "../src/npc-motion";

type Kind = "human" | "cow" | "sheep" | "bird";
type GroundKind = Exclude<Kind, "bird">;
interface Position {
  id: string; kind: GroundKind; x: number; z: number;
  speed: number; maxSpeed: number; radius: number; state: string;
}
interface Snapshot {
  quality: string; status: string; moving: string;
  counts: Record<Kind, number>; positions: Position[];
}
const countsByQuality: Record<string, Record<Kind, number>> = {
  high: { human: 4, cow: 2, sheep: 5, bird: 6 },
  balanced: { human: 3, cow: 2, sheep: 4, bird: 4 },
  mobile: { human: 2, cow: 1, sheep: 3, bird: 3 },
};
const zones = {
  human: { minX: 27, maxX: 43, minZ: -6, maxZ: 6 },
  cow: { minX: 25, maxX: 38, minZ: -19, maxZ: -7 },
  sheep: { minX: 25, maxX: 38, minZ: 7, maxZ: 19 },
};
const speedRanges = { human: [1, 1.35], cow: [.45, .75], sheep: [.4, .7] };

// Read all attributes in a single browser task so an automatic quality change
// cannot put a previous population next to the new profile.
async function snapshot(page: Page): Promise<Snapshot> {
  return page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => ({
    quality: canvas.dataset.qualityLevel ?? "",
    status: canvas.dataset.npcStatus ?? "",
    moving: canvas.dataset.npcMoving ?? "",
    counts: JSON.parse(canvas.dataset.npcCounts ?? "{}"),
    positions: JSON.parse(canvas.dataset.npcPositions ?? "[]"),
  }));
}

function validateState(value: Snapshot, missingBird = false) {
  expect(countsByQuality[value.quality], "camp exposes its current quality profile").toBeDefined();
  const expectedCounts = { ...countsByQuality[value.quality], ...(missingBird ? { bird: 0 } : {}) };
  expect(value.counts).toEqual(expectedCounts);
  expect(value.positions).toHaveLength(value.counts.human + value.counts.cow + value.counts.sheep);
  expect(new Set(value.positions.map(position => position.id)).size).toBe(value.positions.length);
  const court = NPC_COURTYARD_EXCLUSION;
  for (const position of value.positions) {
    const zone = zones[position.kind];
    expect(zone, `${position.id} has a supported ground species`).toBeDefined();
    expect(Number.isFinite(position.x) && Number.isFinite(position.z)).toBe(true);
    expect(position.radius).toBeGreaterThan(0);
    expect(position.maxSpeed).toBeGreaterThanOrEqual(speedRanges[position.kind][0]);
    expect(position.maxSpeed).toBeLessThanOrEqual(speedRanges[position.kind][1]);
    expect(position.speed).toBeGreaterThanOrEqual(0);
    // The public diagnostics round actual velocity to four decimal places.
    expect(position.speed).toBeLessThanOrEqual(position.maxSpeed + .0001);
    expect(["idle", "turn", "walk"]).toContain(position.state);
    expect(position.x - position.radius).toBeGreaterThanOrEqual(zone.minX - .0001);
    expect(position.x + position.radius).toBeLessThanOrEqual(zone.maxX + .0001);
    expect(position.z - position.radius).toBeGreaterThanOrEqual(zone.minZ - .0001);
    expect(position.z + position.radius).toBeLessThanOrEqual(zone.maxZ + .0001);
    const outsideCourt = position.x + position.radius <= court.minX || position.x - position.radius >= court.maxX
      || position.z + position.radius <= court.minZ || position.z - position.radius >= court.maxZ;
    expect(outsideCourt, `${position.id} remains outside the sacred courtyard`).toBe(true);
  }
}

function movedKinds(before: Snapshot, after: Snapshot): Set<GroundKind> {
  const previous = new Map(before.positions.map(position => [position.id, position]));
  return new Set(after.positions.filter(position => {
    const start = previous.get(position.id);
    return start && Math.hypot(position.x - start.x, position.z - start.z) > .1;
  }).map(position => position.kind));
}

async function pauseAndCheck(page: Page) {
  await page.locator("#btn-camp-motion").click();
  await expect(page.locator("canvas")).toHaveAttribute("data-npc-moving", "false");
  const paused = await snapshot(page);
  // Sampling later is necessary: checking only the button state would miss a
  // controller that continues to advance behind the paused UI.
  await page.waitForTimeout(1_200);
  const later = await snapshot(page);
  const previous = new Map(paused.positions.map(position => [position.id, position]));
  expect(later.positions.length).toBeGreaterThanOrEqual(3);
  for (const position of later.positions) {
    const start = previous.get(position.id);
    expect(start, `paused actor ${position.id} was present before the sample`).toBeDefined();
    expect({ x: position.x, z: position.z }).toEqual({ x: start!.x, z: start!.z });
    expect(position.speed).toBe(0);
  }
}

async function openCamp(page: Page, status: string | RegExp) {
  await page.goto("/?view=camp");
  await expect(page.locator("#loading-screen")).toBeHidden({ timeout: 35_000 });
  await expect(page.locator("#camp-hud")).toBeVisible();
  await expect(page.locator("#btn-camp-motion")).toBeInViewport();
  await expect(page.locator("canvas")).toHaveAttribute("data-npc-status", status, { timeout: 20_000 });
  await expect(page.locator("canvas")).toHaveAttribute("data-npc-moving", "false");
}

async function attachCamp(page: Page, info: TestInfo) {
  const file = info.outputPath("camp-life.png");
  await page.screenshot({ path: file, animations: "disabled" });
  await info.attach("camp-life", { path: file, contentType: "image/png" });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("camp actors respect physical bounds, reduced motion, resume and pause", async ({ page }, info) => {
  test.setTimeout(80_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await openCamp(page, "ready");
  const start = await snapshot(page);
  validateState(start);
  await attachCamp(page, info);
  await page.locator("#btn-camp-motion").click();
  await expect(page.locator("canvas")).toHaveAttribute("data-npc-moving", "true");
  await expect.poll(async () => {
    const current = await snapshot(page);
    validateState(current);
    return movedKinds(start, current).size;
  }, { timeout: 15_000, intervals: [500], message: "at least one ground actor actually walks" }).toBeGreaterThan(0);
  await pauseAndCheck(page);
  expect(errors).toEqual([]);
});

test("a failed bird asset leaves people, cows and sheep interactive", async ({ page }) => {
  test.setTimeout(80_000);
  let intercepted = 0;
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/assets/npc/bird.glb", route => { intercepted++; return route.abort("failed"); });
  await openCamp(page, /^partial:.*bird/);
  expect(intercepted).toBeGreaterThan(0);
  const start = await snapshot(page);
  validateState(start, true);
  await page.locator("#btn-camp-motion").click();
  await expect(page.locator("canvas")).toHaveAttribute("data-npc-moving", "true");
  await expect.poll(async () => {
    const current = await snapshot(page);
    validateState(current, true);
    const moved = movedKinds(start, current);
    return moved.has("cow") && moved.has("sheep");
  }, { timeout: 15_000, intervals: [500], message: "surviving cow and sheep animation systems keep walking" }).toBe(true);
  await pauseAndCheck(page);
  // The failed request is expected; unhandled JavaScript errors are not.
  expect(errors).toEqual([]);
});
