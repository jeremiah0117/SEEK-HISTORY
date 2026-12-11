import { test, expect } from "@playwright/test";
import { createAgent, isNpcPositionSafe, NPC_COURTYARD_EXCLUSION, stepAgents, type NpcAgent, type NpcKind, type NpcObstacle } from "../src/npc-motion";

const zone = { minX: 26, maxX: 42, minZ: -8, maxZ: 8 };
const make = (kind: NpcKind = "human", seed = 11) => createAgent({ id: `${kind}-${seed}`, kind, seed, zone, position: { x: 30, z: 0 } });
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

test("all kinds keep physical speed limits and zone/courtyard clearance over long simulated visits", () => {
  for (const kind of ["human", "cow", "sheep"] as const) {
    const agent = make(kind);
    const states = new Set<string>();
    for (let frame = 0; frame < 12_000; frame++) {
      const before = { ...agent.position };
      const dt = [1 / 60, 1 / 30, .1][frame % 3];
      stepAgents([agent], dt);
      if (dist(before, agent.position) > agent.maxSpeed * dt + 1e-8 || agent.speed < 0 || agent.speed > agent.maxSpeed + 1e-8) {
        throw new Error(`${kind} exceeded its speed budget at frame ${frame}`);
      }
      if (!isNpcPositionSafe(agent.position, agent.radius, agent.zone)) throw new Error(`${kind} left its safe region at frame ${frame}`);
      states.add(agent.state);
    }
    expect(agent.gaitDistance).toBeGreaterThan(30);
    expect(states.has("idle")).toBe(true);
    expect(states.has("walk")).toBe(true);
    expect(states.has("turn")).toBe(true);
  }
});

test("thin tent bounds and visitor circles block motion without tunnelling", () => {
  const obstacles: NpcObstacle[] = [{ id: "thin-tent-wall", minX: 34, maxX: 34.03, minZ: -8, maxZ: 8 }];
  const agent = make("human", 7);
  const player = { x: 31.5, z: 0, radius: .35 };
  for (let frame = 0; frame < 2_000; frame++) {
    const before = { ...agent.position };
    stepAgents([agent], .2, obstacles, player);
    if (agent.position.x + agent.radius >= 34 || !isNpcPositionSafe(agent.position, agent.radius, agent.zone, obstacles)) throw new Error(`Tent collision at frame ${frame}`);
    if (dist(agent.position, player) < agent.radius + player.radius + .12 - 1e-8) throw new Error(`Visitor collision at frame ${frame}`);
    if (dist(before, agent.position) > .2 * agent.maxSpeed + 1e-8) throw new Error(`Tunnelling at frame ${frame}`);
  }
  expect(agent.gaitDistance).toBeGreaterThan(10);
});

test("multiple wandering agents preserve separation", () => {
  const agents = [0, 1, 2, 3].map(i => createAgent({ id: `sheep-${i}`, kind: "sheep", seed: i + 1, zone, position: { x: 29 + i * 2, z: 1 } }));
  for (let frame = 0; frame < 2_400; frame++) {
    stepAgents(agents, 1 / 30);
    for (let a = 0; a < agents.length; a++) for (let b = a + 1; b < agents.length; b++) {
      if (dist(agents[a].position, agents[b].position) < agents[a].radius + agents[b].radius + .12 - 1e-8) throw new Error(`NPC overlap ${a}/${b} at frame ${frame}`);
    }
  }
  expect(agents.every(agent => agent.gaitDistance > 4)).toBe(true);
});

test("seeds reproduce motion, vary individuals, and paused/invalid frames never advance", () => {
  const first = make("human", 30), same = make("human", 30), other = make("human", 31);
  for (let i = 0; i < 600; i++) {
    stepAgents([first], 1 / 60); stepAgents([same], 1 / 60); stepAgents([other], 1 / 60);
  }
  expect(first.position).toEqual(same.position);
  expect(first.gaitDistance).toEqual(same.gaitDistance);
  expect(dist(first.position, other.position)).toBeGreaterThan(.2);
  const snapshot = JSON.stringify(first);
  for (const dt of [0, -1, NaN, Infinity]) stepAgents([first], dt);
  expect(JSON.stringify(first)).toBe(snapshot);
});

test("30 and 60 FPS produce similar motion and a resumed tab cannot fast-forward", () => {
  const slow = make("human", 12), fast = make("human", 12);
  for (let i = 0; i < 360; i++) stepAgents([slow], 1 / 30);
  for (let i = 0; i < 720; i++) stepAgents([fast], 1 / 60);
  expect(dist(slow.position, fast.position)).toBeLessThan(.15);
  expect(Math.abs(slow.gaitDistance - fast.gaitDistance)).toBeLessThan(.15);
  const before = { ...fast.position };
  stepAgents([fast], 60);
  expect(dist(before, fast.position)).toBeLessThanOrEqual(fast.maxSpeed * .25 + 1e-8);
});

test("invalid spawns fail closed and feet remain outside the courtyard even with overlapping zones", () => {
  expect(() => createAgent({ id: "inside", kind: "human", seed: 1, zone: { minX: -40, maxX: 40, minZ: -30, maxZ: 30 }, position: { x: 0, z: 0 } })).toThrow(/clear/);
  expect(() => createAgent({ id: "edge", kind: "cow", seed: 1, zone, position: { x: 26.1, z: 0 } })).toThrow(/clear/);
  expect(() => createAgent({ id: "fast", kind: "sheep", seed: 1, zone, position: { x: 30, z: 0 }, speed: 12 })).toThrow(/speed/);
  const agent: NpcAgent = createAgent({ id: "east", kind: "human", seed: 1, zone: { minX: 10, maxX: 35, minZ: -8, maxZ: 8 }, position: { x: 26, z: 0 } });
  for (let i = 0; i < 3_000; i++) {
    stepAgents([agent], 1 / 30);
    if (agent.position.x - agent.radius <= NPC_COURTYARD_EXCLUSION.maxX) throw new Error(`Courtyard entry at frame ${i}`);
  }
});
