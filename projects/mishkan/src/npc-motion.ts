import { cubits, RECONSTRUCTION } from "./domain/geometry-contract";

export type NpcKind = "human" | "cow" | "sheep";
export type NpcState = "idle" | "turn" | "walk";
export interface Point2 { x: number; z: number }
export interface NpcZone { minX: number; maxX: number; minZ: number; maxZ: number }
export interface NpcObstacle extends NpcZone { id?: string }
export interface NpcCircle extends Point2 { radius: number }

/** T3 animation settings in metres/seconds, not claims about ancient breeds. */
export const NPC_MOTION_DEFAULTS: Record<NpcKind, {
  speed: readonly [number, number]; radius: number; turnRate: number; acceleration: number;
}> = {
  human: { speed: [1, 1.35], radius: .32, turnRate: 1.8, acceleration: 1.5 },
  cow: { speed: [.45, .75], radius: .78, turnRate: 1.15, acceleration: .8 },
  sheep: { speed: [.4, .7], radius: .46, turnRate: 1.7, acceleration: 1.05 },
};

const halfX = cubits(RECONSTRUCTION.dimensionsInCubits.courtyard.length) / 2;
const halfZ = cubits(RECONSTRUCTION.dimensionsInCubits.courtyard.width) / 2;
/** A conservative closed exclusion: ambient NPCs never use the visitor gate. */
export const NPC_COURTYARD_EXCLUSION: NpcObstacle = {
  id: "courtyard", minX: -halfX, maxX: halfX, minZ: -halfZ, maxZ: halfZ,
};
const CLEARANCE = .12;
const MAX_STEP = 1 / 30;
const MAX_FRAME = .25; // Do not catch up a suspended/background tab in one jump.

export interface NpcSpec {
  id: string;
  kind: NpcKind;
  position: Point2;
  zone: NpcZone;
  seed: number;
  /** Optional fixed cruising speed, still in metres/second. */
  speed?: number;
  radius?: number;
  yaw?: number;
}

export interface NpcAgent {
  readonly id: string;
  readonly kind: NpcKind;
  readonly zone: NpcZone;
  readonly radius: number;
  readonly maxSpeed: number;
  /** Babylon convention: yaw 0 faces +Z, yaw PI/2 faces +X. */
  yaw: number;
  position: Point2;
  speed: number;
  /** Accumulated actual travel, useful for gait phase without foot sliding. */
  gaitDistance: number;
  state: NpcState;
}

interface Runtime { random: () => number; target: Point2 | null; wait: number }
const runtimes = new WeakMap<NpcAgent, Runtime>();
const distance = (a: Point2, b: Point2) => Math.hypot(a.x - b.x, a.z - b.z);
const inside = (p: Point2, box: NpcZone, expansion = 0) =>
  p.x >= box.minX - expansion && p.x <= box.maxX + expansion &&
  p.z >= box.minZ - expansion && p.z <= box.maxZ + expansion;

function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isNpcPositionSafe(position: Point2, radius: number, zone: NpcZone, obstacles: readonly NpcObstacle[] = []): boolean {
  if (![position.x, position.z, radius].every(Number.isFinite) || radius <= 0) return false;
  if (!inside(position, zone, -radius)) return false;
  return ![NPC_COURTYARD_EXCLUSION, ...obstacles].some(box => inside(position, box, radius + CLEARANCE));
}

export function createAgent(spec: NpcSpec, obstacles: readonly NpcObstacle[] = []): NpcAgent {
  const defaults = NPC_MOTION_DEFAULTS[spec.kind];
  const random = seededRandom(spec.seed);
  const radius = spec.radius ?? defaults.radius;
  const speed = spec.speed ?? defaults.speed[0] + random() * (defaults.speed[1] - defaults.speed[0]);
  if (!Number.isFinite(speed) || speed <= 0 || speed > defaults.speed[1]) throw new Error(`Invalid ${spec.kind} cruising speed`);
  if (!Object.values(spec.zone).every(Number.isFinite) || !isNpcPositionSafe(spec.position, radius, spec.zone, obstacles)) {
    throw new Error(`NPC ${spec.id} must spawn inside its zone and clear of the courtyard/obstacles`);
  }
  const agent: NpcAgent = {
    id: spec.id, kind: spec.kind, zone: { ...spec.zone }, radius, maxSpeed: speed,
    position: { ...spec.position }, yaw: spec.yaw ?? random() * Math.PI * 2,
    speed: 0, gaitDistance: 0, state: "idle",
  };
  runtimes.set(agent, { random, target: null, wait: .4 + random() * 2.4 });
  return agent;
}

/** Liang-Barsky slab clipping against an expanded footprint; protects thin fences. */
function crossesBox(from: Point2, to: Point2, box: NpcObstacle, radius: number): boolean {
  let near = 0, far = 1;
  const delta = { x: to.x - from.x, z: to.z - from.z };
  for (const [axis, low, high] of [["x", box.minX - radius, box.maxX + radius], ["z", box.minZ - radius, box.maxZ + radius]] as const) {
    if (Math.abs(delta[axis]) < 1e-10) {
      if (from[axis] < low || from[axis] > high) return false;
    } else {
      let first = (low - from[axis]) / delta[axis];
      let last = (high - from[axis]) / delta[axis];
      if (first > last) [first, last] = [last, first];
      near = Math.max(near, first); far = Math.min(far, last);
      if (near > far) return false;
    }
  }
  return true;
}

function crossesCircle(from: Point2, to: Point2, circle: NpcCircle, radius: number): boolean {
  const safeRadius = circle.radius + radius + CLEARANCE;
  const startDistance = distance(from, circle);
  // If a visitor walks into an NPC, permit the NPC to move away instead of
  // teleporting it or trapping it inside the visitor's collision circle.
  if (startDistance < safeRadius) return distance(to, circle) <= startDistance + 1e-8;
  const dx = to.x - from.x, dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((circle.x - from.x) * dx + (circle.z - from.z) * dz) / lengthSquared));
  return Math.hypot(from.x + t * dx - circle.x, from.z + t * dz - circle.z) < safeRadius;
}

function pathClear(agent: NpcAgent, to: Point2, obstacles: readonly NpcObstacle[], circles: readonly NpcCircle[]): boolean {
  if (!isNpcPositionSafe(to, agent.radius, agent.zone, obstacles)) return false;
  if (crossesBox(agent.position, to, NPC_COURTYARD_EXCLUSION, agent.radius + CLEARANCE)) return false;
  if (obstacles.some(box => crossesBox(agent.position, to, box, agent.radius + CLEARANCE))) return false;
  return !circles.some(circle => crossesCircle(agent.position, to, circle, agent.radius));
}

function chooseTarget(agent: NpcAgent, runtime: Runtime, obstacles: readonly NpcObstacle[], circles: readonly NpcCircle[]): void {
  const zone = agent.zone;
  for (let attempt = 0; attempt < 24; attempt++) {
    const target = {
      x: zone.minX + agent.radius + runtime.random() * (zone.maxX - zone.minX - agent.radius * 2),
      z: zone.minZ + agent.radius + runtime.random() * (zone.maxZ - zone.minZ - agent.radius * 2),
    };
    if (distance(agent.position, target) >= 1 && pathClear(agent, target, obstacles, circles)) {
      runtime.target = target;
      return;
    }
  }
  runtime.wait = .8 + runtime.random();
}

/**
 * Call once per render frame with seconds. Target selection is event-driven;
 * no navmesh, physics engine or mesh raycast is needed for these sparse pens.
 * Obstacles should be conservative world-space XZ bounds of tents/tree trunks.
 * Spawn validation is the caller's responsibility for other agents/player.
 */
export function stepAgents(agents: readonly NpcAgent[], dt: number, obstacles: readonly NpcObstacle[] = [], player?: NpcCircle): void {
  if (!Number.isFinite(dt) || dt <= 0) return;
  let remaining = Math.min(dt, MAX_FRAME);
  while (remaining > 1e-9) {
    const step = Math.min(MAX_STEP, remaining);
    remaining -= step;
    for (const agent of agents) {
      const runtime = runtimes.get(agent);
      if (!runtime) throw new Error("NPC agents must be created with createAgent");
      const circles: NpcCircle[] = agents.filter(other => other !== agent).map(other => ({ ...other.position, radius: other.radius }));
      if (player) circles.push(player);
      const defaults = NPC_MOTION_DEFAULTS[agent.kind];
      if (!runtime.target) {
        agent.speed = 0; agent.state = "idle";
        runtime.wait = Math.max(0, runtime.wait - step);
        if (runtime.wait === 0) chooseTarget(agent, runtime, obstacles, circles);
        if (!runtime.target) continue;
      }
      const target = runtime.target;
      const toTarget = distance(agent.position, target);
      if (toTarget < .13) {
        runtime.target = null; runtime.wait = 1.2 + runtime.random() * 4;
        agent.speed = 0; agent.state = "idle";
        continue;
      }
      const desiredYaw = Math.atan2(target.x - agent.position.x, target.z - agent.position.z);
      const yawDelta = Math.atan2(Math.sin(desiredYaw - agent.yaw), Math.cos(desiredYaw - agent.yaw));
      agent.yaw += Math.max(-defaults.turnRate * step, Math.min(defaults.turnRate * step, yawDelta));
      const turnFactor = Math.abs(yawDelta) > Math.PI / 3 ? 0 : Math.max(0, Math.cos(yawDelta));
      const desiredSpeed = Math.min(agent.maxSpeed * turnFactor, Math.sqrt(2 * defaults.acceleration * Math.max(0, toTarget - .12)));
      agent.speed += Math.max(-defaults.acceleration * step, Math.min(defaults.acceleration * step, desiredSpeed - agent.speed));
      const travel = Math.min(toTarget, agent.speed * step);
      const next = { x: agent.position.x + Math.sin(agent.yaw) * travel, z: agent.position.z + Math.cos(agent.yaw) * travel };
      if (travel > 1e-7 && !pathClear(agent, next, obstacles, circles)) {
        runtime.target = null; runtime.wait = .25 + runtime.random() * .6;
        agent.speed = 0; agent.state = "idle";
        continue;
      }
      agent.position.x = next.x; agent.position.z = next.z;
      agent.gaitDistance += travel;
      agent.state = travel > .001 ? "walk" : "turn";
    }
  }
}
