import { AbstractMesh, AnimationGroup, AssetContainer, LoadAssetContainerAsync, MeshBuilder, PBRMaterial, Scene, TransformNode, Vector3 } from "@babylonjs/core";
import type { QualityLevel } from "./config";
import { createCampPerson } from "./camp-models";
import { createAgent, stepAgents, type NpcAgent, type NpcKind, type NpcObstacle, type NpcZone } from "./npc-motion";

const COUNTS = {
  high: { human: 4, cow: 2, sheep: 5, bird: 6 },
  balanced: { human: 3, cow: 2, sheep: 4, bird: 4 },
  mobile: { human: 2, cow: 1, sheep: 3, bird: 3 },
};
const ZONES: Record<NpcKind, NpcZone> = {
  human: { minX: 27, maxX: 43, minZ: -6, maxZ: 6 },
  cow: { minX: 25, maxX: 38, minZ: -19, maxZ: -7 },
  sheep: { minX: 25, maxX: 38, minZ: 7, maxZ: 19 },
};
interface Actor {
  kind: NpcKind; ordinal: number; agent: NpcAgent; root: TransformNode;
  animate: (distance: number, speed: number, time: number) => void;
  groups: AnimationGroup[]; current?: AnimationGroup;
}
interface Flyer { root: TransformNode; groups: AnimationGroup[]; ordinal: number; radius: number; phase: number; }

/** Small, bounded ambient cast. Population, clothes, breeds and paths are T3 art. */
export async function createCampLife(scene: Scene, quality: QualityLevel, shadows: AbstractMesh[]) {
  const root = new TransformNode("camp-life", scene);
  root.metadata = { evidenceTier: "t3", role: "ambient-interpretation-not-historical-census" };
  const actors: Actor[] = [], birds: Flyer[] = [], containers: AssetContainer[] = [];
  const failures: string[] = [];
  let currentQuality = quality, moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let clock = 0, lastAnimationActive = true, lastDebug = -1;
  const obstacles: NpcObstacle[] = scene.meshes.filter(mesh => mesh.name.startsWith("camp-tent-")).map(mesh => {
    mesh.computeWorldMatrix(true);
    const b = mesh.getBoundingInfo().boundingBox;
    return { id: mesh.name, minX: b.minimumWorld.x, maxX: b.maximumWorld.x, minZ: b.minimumWorld.z, maxZ: b.maximumWorld.z };
  });
  const visible = (actor: { kind: NpcKind; ordinal: number }) => actor.ordinal < COUNTS[currentQuality][actor.kind];
  const ground = -.18; // All chosen zones are within the flat, authored terrain radius (<52m).
  const markMesh = (mesh: AbstractMesh) => { mesh.isPickable = false; mesh.receiveShadows = true; };
  const addCollider = (actorRoot: TransformNode, id: string, width: number, height: number, depth: number) => {
    const collider = MeshBuilder.CreateBox(`npc-collision-${id}`, { width, height, depth }, scene);
    collider.parent = actorRoot; collider.position.y = height / 2;
    collider.isVisible = false; collider.isPickable = false; collider.checkCollisions = true;
  };
  for (let i = 0; i < COUNTS.high.human; i++) {
    const height = [1.72, 1.67, 1.78, 1.70][i];
    const person = createCampPerson(scene, i, height);
    person.root.parent = root;
    person.meshes.forEach(markMesh); shadows.push(...person.meshes);
    const agent = createAgent({ id: `human-${i}`, kind: "human", seed: 410 + i,
      position: { x: 28.5 + i * 3.4, z: i % 2 ? -3.5 : 3.5 }, zone: ZONES.human }, obstacles);
    person.root.position.set(agent.position.x, ground, agent.position.z);
    person.root.rotation.y = agent.yaw;
    addCollider(person.root, agent.id, .48, height, .42);
    actors.push({ kind: "human", ordinal: i, agent, root: person.root, animate: person.animate, groups: [] });
  }
  async function load(kind: "cow" | "sheep" | "bird") {
    try {
      const container = await LoadAssetContainerAsync(`./assets/npc/${kind}.glb`, scene);
      containers.push(container);
      for (const material of container.materials) if (material instanceof PBRMaterial) {
        material.metallic = 0; material.roughness = .91; material.maxSimultaneousLights = 2;
      }
      for (let i = 0; i < COUNTS.high[kind]; i++) {
        const wrapper = new TransformNode(`npc-${kind}-${i}`, scene); wrapper.parent = root;
        const model = new TransformNode(`npc-${kind}-${i}-scale`, scene); model.parent = wrapper;
        const instance = container.instantiateModelsToScene(name => `npc-${kind}-${i}-${name}`, false, { doNotInstantiate: true });
        for (const node of instance.rootNodes) node.parent = model;
        for (const group of instance.animationGroups) group.stop();
        const meshes = model.getChildMeshes().filter(mesh => mesh.getTotalVertices() > 0);
        meshes.forEach(mesh => { mesh.computeWorldMatrix(true); markMesh(mesh); });
        const bounds = model.getHierarchyBoundingVectors();
        const height = bounds.max.y - bounds.min.y, width = bounds.max.x - bounds.min.x;
        const desired = kind === "cow" ? 1.35 - i * .08 : kind === "sheep" ? .76 - (i % 3) * .035 : 1.15;
        const scale = desired / (kind === "bird" ? width : height);
        if (!Number.isFinite(scale) || scale <= 0) throw new Error(`Invalid ${kind} bounds`);
        model.scaling.setAll(scale);
        // Preserve the loader's handedness transform and measure its real forward.
        // glTF mammals face +Z, the bird -Z; the controller always faces +Z.
        const importRoot = instance.rootNodes[0];
        importRoot.computeWorldMatrix(true);
        const importedForward = Vector3.TransformNormal(new Vector3(0, 0, kind === "bird" ? -1 : 1), importRoot.getWorldMatrix());
        model.rotation.y = -Math.atan2(importedForward.x, importedForward.z);
        // Centre the imported body over its avoidance circle/collider, not the
        // author's rig origin (which is offset toward the hind legs).
        const centre = bounds.min.add(bounds.max).scale(.5);
        const cos = Math.cos(model.rotation.y), sin = Math.sin(model.rotation.y);
        model.position.x = -(centre.x * cos + centre.z * sin) * scale;
        model.position.z = -(-centre.x * sin + centre.z * cos) * scale;
        model.position.y = kind === "bird" ? 0 : -bounds.min.y * scale;
        wrapper.metadata = { kind, evidenceTier: "t3", units: "meters", measuredSize: desired,
          measurement: kind === "bird" ? "rest-pose-wingspan" : "rest-pose-total-height", source: "Quaternius CC0", scale };
        if (kind === "bird") {
          const flight = instance.animationGroups.find(group => /flying/i.test(group.name));
          if (flight) flight.start(true, .95 + i * .03);
          birds.push({ root: wrapper, groups: instance.animationGroups, ordinal: i, radius: 17 + i * .55, phase: i * .13 });
        } else {
          shadows.push(...meshes);
          const agent = createAgent({ id: `${kind}-${i}`, kind, seed: (kind === "cow" ? 510 : 610) + i,
            position: { x: 28 + (i % 3) * 3, z: kind === "cow" ? -10 - i * 5 : 9 + Math.floor(i / 3) * 4 },
            zone: ZONES[kind], radius: kind === "cow" ? 1.24 : .6 }, obstacles);
          wrapper.position.set(agent.position.x, ground, agent.position.z); wrapper.rotation.y = agent.yaw;
          addCollider(wrapper, agent.id, kind === "cow" ? .65 : .47, desired, kind === "cow" ? 2.2 : 1.0);
          actors.push({ kind, ordinal: i, agent, root: wrapper, groups: instance.animationGroups, animate: () => undefined });
        }
      }
    } catch (error) { failures.push(kind); console.warn(`营地 ${kind} 模型未载入`, error); }
  }
  await Promise.all([load("cow"), load("sheep"), load("bird")]);
  const canvas = scene.getEngine().getRenderingCanvas();
  const updateDebug = () => {
    if (!canvas) return;
    const active = actors.filter(visible);
    canvas.dataset.npcStatus = failures.length ? `partial:${failures.join(",")}` : "ready";
    canvas.dataset.npcMoving = String(moving);
    canvas.dataset.npcCounts = JSON.stringify({ human: active.filter(a => a.kind === "human").length,
      cow: active.filter(a => a.kind === "cow").length, sheep: active.filter(a => a.kind === "sheep").length,
      bird: birds.filter(b => b.ordinal < COUNTS[currentQuality].bird).length });
    // Actual simulation state, also used by repeatable scale/obstacle QA.
    canvas.dataset.npcPositions = JSON.stringify(active.map(a => ({ id: a.agent.id, kind: a.kind,
      x: +a.agent.position.x.toFixed(4), z: +a.agent.position.z.toFixed(4), speed: +a.agent.speed.toFixed(4),
      maxSpeed: a.agent.maxSpeed, radius: a.agent.radius, state: a.agent.state })));
  };
  const setQuality = (level: QualityLevel) => {
    currentQuality = level;
    for (const actor of actors) { actor.root.setEnabled(visible(actor)); if (!visible(actor)) actor.groups.forEach(group => group.pause()); }
    for (const bird of birds) { bird.root.setEnabled(bird.ordinal < COUNTS[level].bird); if (!bird.root.isEnabled()) bird.groups.forEach(group => group.pause()); }
    lastAnimationActive = false; updateDebug();
  };
  function update(dt: number, active: boolean, player?: Vector3) {
    const playing = moving && active && !document.hidden;
    const enabledActors = actors.filter(visible);
    if (playing) {
      clock += dt;
      stepAgents(enabledActors.map(a => a.agent), dt, obstacles, player ? { x: player.x, z: player.z, radius: .4 } : undefined);
    }
    for (const actor of enabledActors) {
      actor.root.position.set(actor.agent.position.x, ground, actor.agent.position.z);
      actor.root.rotation.y = actor.agent.yaw;
      if (playing) actor.animate(actor.agent.gaitDistance, actor.agent.speed, clock);
      if (!playing) { actor.groups.forEach(group => group.pause()); continue; }
      const walking = actor.agent.speed > .04;
      const next = actor.groups.find(group => walking ? /-Walk$/.test(group.name) : /-Idle$/.test(group.name));
      if (next && (actor.current !== next || !lastAnimationActive)) {
        actor.groups.forEach(group => group.stop());
        next.start(true, walking ? Math.max(.3, actor.agent.speed / (actor.kind === "cow" ? .55 : .5)) : 1);
        actor.current = next;
      }
      if (next && walking) next.speedRatio = Math.max(.3, actor.agent.speed / (actor.kind === "cow" ? .55 : .5));
    }
    for (const bird of birds) {
      if (!bird.root.isEnabled()) continue;
      const theta = clock * (7 / bird.radius) - 1.7 + bird.phase;
      bird.root.position.set(31 + Math.cos(theta) * bird.radius, 8.2 + bird.ordinal * .3 + Math.sin(theta * 1.5) * .7, Math.sin(theta) * bird.radius);
      bird.root.rotation.set(.025 * Math.cos(theta * 1.5), -theta, -.10);
      const flight = bird.groups.find(group => /flying/i.test(group.name));
      if (!playing) flight?.pause(); else if (!lastAnimationActive) flight?.play(true);
    }
    lastAnimationActive = playing;
    if (clock - lastDebug >= .4 || !playing) { updateDebug(); lastDebug = clock; }
  }
  setQuality(quality); update(0, false);
  return { update, setQuality,
    setMoving(value: boolean) { moving = value; lastAnimationActive = false; if (!moving) actors.forEach(actor => { actor.agent.speed = 0; }); updateDebug(); },
    getMoving: () => moving,
    getStatus: () => failures.length ? `部分模型未载入：${failures.join("、")}` : "人物、牛羊与飞鸟 · 环境演绎 T3",
    dispose() { containers.forEach(container => container.dispose()); root.dispose(); },
  };
}
