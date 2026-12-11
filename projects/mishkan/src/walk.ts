import {
  AbstractMesh, FreeCameraMouseInput, MeshBuilder, Ray, Scene, UniversalCamera, Vector3,
} from "@babylonjs/core";
import { SCENE_CONFIG } from "./config";
import { CUBIT, STATIONS } from "./content";
import { SANCTUARY } from "./domain/geometry-contract";

const gateX = SCENE_CONFIG.courtyardLength / 2;
const stationIndex = (key: string) => STATIONS.findIndex((station) => station.key === key);
const movementKeys = new Set(["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/** Use the visible hanging geometry for openings and occlusion, simple volumes for furniture. */
function prepareWalkGeometry(scene: Scene) {
  const focusMeshes = new Map<AbstractMesh, number>();
  const occluders = new Set<AbstractMesh>();
  const register = (mesh: AbstractMesh, key?: string) => {
    occluders.add(mesh);
    if (key) focusMeshes.set(mesh, stationIndex(key));
  };
  for (const mesh of scene.meshes) {
    const name = mesh.name;
    if (/^(north|south|east|west)-(curtain|board|post)|^back-board/.test(name)) {
      mesh.checkCollisions = true;
      register(mesh, name.includes("curtain") ? "courtyard" : undefined);
    } else if (/^(gate-|veil-|tent-door-)/.test(name)) {
      mesh.checkCollisions = true;
      register(mesh, name.startsWith("gate-") ? "gate" : name.startsWith("veil-") ? "veil" : "tent-door");
    } else if (/^(Cover_|Goat_|Ram_|outer-cover-|goat-hair-layer)/.test(name)) {
      register(mesh, "coverings");
      mesh.checkCollisions = true;
    } else if (["tent-floor", "courtyard-border"].includes(name) || name.startsWith("camp-tent-")) {
      mesh.checkCollisions = true;
    }
  }

  // All measurements follow the furniture in scene.ts. Invisible collision volumes
  // keep small relief, feathers and flame geometry out of per-frame collision checks.
  const furniture = [
    { key: "altar", root: "bronze-altar", width: 5 * CUBIT, height: 1.5, depth: 5 * CUBIT },
    { key: "laver", root: "bronze-laver", width: 1.18, height: 0.94, depth: 1.18 },
    { key: "menorah", root: "menorah", width: 1.45, height: 1.55, depth: 0.7 },
    { key: "table", root: "bread-table", width: 1.42, height: 0.88, depth: 0.58 },
    { key: "incense", root: "incense-altar", width: 0.57, height: 1.04, depth: 0.57 },
    { key: "priest", root: "high-priest", width: 0.58, height: 1.92, depth: 0.59 },
  ];
  for (const { key, root, width, height, depth } of furniture) {
    const node = scene.getTransformNodeByName(root);
    if (!node) continue;
    const body = MeshBuilder.CreateBox("walk-collision-" + key, { width, height, depth }, scene);
    body.parent = node;
    body.position.y = height / 2;
    body.isVisible = false;
    body.isPickable = false;
    body.checkCollisions = true;
    for (const part of node.getChildMeshes()) {
      if (part !== body) register(part, key);
    }
  }
  return { focusMeshes, occluders };
}

export function createWalk(scene: Scene, canvas: HTMLCanvasElement) {
  const { focusMeshes, occluders } = prepareWalkGeometry(scene);
  const spawn = new Vector3(gateX + 3.5, 1.45, 0);
  const camera = new UniversalCamera("visitor-camera", spawn.clone(), scene);
  camera.minZ = 0.035;
  camera.maxZ = 540;
  camera.fov = 0.98;
  camera.ellipsoid.set(0.22, 0.81, 0.22);
  camera.checkCollisions = true;
  camera.applyGravity = true;
  camera.inertia = 0;
  scene.collisionsEnabled = true;
  scene.gravity.set(0, -0.09, 0);

  // The same pointer drag supports mouse, pen and a single finger. Translation
  // is horizontal even while looking up at the veil or down at a label.
  camera.inputs.clear();
  camera.inputs.add(new FreeCameraMouseInput(true));
  camera.angularSensibility = 520;
  const keys = new Set<string>();
  let enabled = false;
  let paused = false;
  let touchSide = 0;
  let touchForward = 0;
  function clearInputs() {
    keys.clear();
    touchSide = touchForward = 0;
    camera.cameraDirection.setAll(0);
    camera.cameraRotation.setAll(0);
  }
  const keydown = (event: KeyboardEvent) => {
    if (!enabled || paused || event.altKey || event.metaKey || event.ctrlKey || !movementKeys.has(event.code)) return;
    if (event.target instanceof HTMLElement && event.target.closest("dialog,input,textarea,select,[contenteditable=true]")) return;
    keys.add(event.code);
    event.preventDefault();
  };
  const keyup = (event: KeyboardEvent) => { keys.delete(event.code); };
  const visibilityChanged = () => { if (document.hidden) clearInputs(); };
  window.addEventListener("keydown", keydown);
  window.addEventListener("keyup", keyup);
  window.addEventListener("blur", clearInputs);
  document.addEventListener("visibilitychange", visibilityChanged);

  function updateControls() {
    camera.detachControl();
    clearInputs();
    if (enabled && !paused) camera.attachControl(canvas, false);
  }
  function resetPose() {
    camera.position.copyFrom(spawn);
    camera.rotation.set(0, -Math.PI / 2, 0);
  }
  const keyAxis = (a: string, arrow: string) => Number(keys.has(a) || keys.has(arrow));
  function move(dt: number) {
    if (!enabled || paused) return;
    if (camera.position.y < -4) resetPose();
    const side = touchSide + keyAxis("KeyD", "ArrowRight") - keyAxis("KeyA", "ArrowLeft");
    const forward = touchForward + keyAxis("KeyW", "ArrowUp") - keyAxis("KeyS", "ArrowDown");
    const distance = dt * 2.45 / Math.max(1, Math.hypot(side, forward));
    const sin = Math.sin(camera.rotation.y), cos = Math.cos(camera.rotation.y);
    camera.cameraDirection.set((forward * sin + side * cos) * distance, 0, (forward * cos - side * sin) * distance);
  }

  const ray = new Ray(Vector3.Zero(), Vector3.Forward(), 3.8);
  const isOccluder = (mesh: AbstractMesh) => occluders.has(mesh) && mesh.isEnabled() && mesh.isVisible;
  const anchors = STATIONS.map((station) => {
    const point = Vector3.FromArray(station.target);
    if (station.key === "gate") point.set(gateX, 1.48, 0);
    if (station.key === "tent-door") point.set(SANCTUARY.frontX, 1.48, 0.55);
    if (station.key === "veil") point.set(SANCTUARY.veilX, 1.55, 0);
    return point;
  });
  const visibleKeys = new Set(["gate", "tent-door", "veil", "altar", "laver", "menorah", "table", "incense", "priest"]);
  function findVisibleStation(previous: number | null) {
    const look = camera.getForwardRay(1).direction;
    ray.origin.copyFrom(camera.position);
    ray.direction.copyFrom(look);
    ray.length = 3.45;
    // Aiming at the actual cloth selects it anywhere across its span.
    const directHit = scene.pickWithRay(ray, isOccluder, false)?.pickedMesh;
    if (directHit && focusMeshes.has(directHit)) return focusMeshes.get(directHit)!;
    // For openings and small objects also allow looking a little off-centre.
    let best: number | null = null;
    let shortest = Infinity;
    for (const [i, station] of STATIONS.entries()) {
      if (!visibleKeys.has(station.key)) continue;
      const target = anchors[i];
      if (station.key === "veil") target.z = Math.max(-1.9, Math.min(1.9, camera.position.z));
      const direction = target.subtract(camera.position);
      const distance = direction.length();
      if (distance < 0.002 || distance > (previous === i ? 3.8 : 3.15) || distance >= shortest) continue;
      direction.scaleInPlace(1 / distance);
      if (Vector3.Dot(direction, look) < (previous === i ? 0.65 : 0.72)) continue;
      ray.direction.copyFrom(direction);
      ray.length = distance + 0.015;
      const obstruction = scene.pickWithRay(ray, isOccluder, false)?.pickedMesh;
      if (obstruction && focusMeshes.get(obstruction) !== i) continue;
      best = i;
      shortest = distance;
    }
    return best;
  }
  return {
    camera, move, findVisibleStation,
    start(resume: boolean) {
      if (!resume) resetPose();
      enabled = true;
      paused = false;
      scene.activeCamera = camera;
      updateControls();
      canvas.focus({ preventScroll: true });
    },
    stop() { enabled = false; updateControls(); },
    pause(value: boolean) { if (paused !== value) { paused = value; updateControls(); } },
    input(side: number, forward: number) {
      if (!enabled || paused) return;
      touchSide = Math.max(-1, Math.min(1, side));
      touchForward = Math.max(-1, Math.min(1, forward));
    },
    dispose() {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", clearInputs);
      document.removeEventListener("visibilitychange", visibilityChanged);
    },
  };
}
