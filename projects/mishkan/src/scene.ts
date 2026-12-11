import {
  AbstractMesh,
  ArcRotateCamera,
  CascadedShadowGenerator,
  Color3,
  Color4,
  DefaultRenderingPipeline,
  DirectionalLight,
  Engine,
  GlowLayer,
  CubeTexture,
  HemisphericLight,
  ImageProcessingConfiguration,
  LoadAssetContainerAsync,
  Mesh,
  MeshBuilder,
  ParticleSystem,
  PBRMaterial,
  PointLight,
  PointerEventTypes,
  Scene,
  SceneLoader,
  ShadowGenerator,
  SSAO2RenderingPipeline,
  Texture,
  TransformNode,
  Vector3,
  VertexBuffer,
  VertexData,
  type AssetContainer,
} from "@babylonjs/core";
import "@babylonjs/core/Rendering/geometryBufferRendererSceneComponent.js";
import "@babylonjs/core/Rendering/prePassRendererSceneComponent.js";
import { SCENE_CONFIG, type QualityLevel, type RenderProfile, QUALITY_PROFILES } from "./config";
import { CUBIT, STATIONS } from "./content";
import { createMaterials, type MishkanMaterials } from "./materials";
import { ARK_GEOMETRY, headingFromScene, RECONSTRUCTION, SANCTUARY } from "./domain/geometry-contract";
import { createWalk } from "./walk";
import { createArkDisplay, type ArkView } from "./ark-display";
import { createHanging } from "./drapery";
import { makeDistantLandscape } from "./landscape";
import { createCampLife } from "./camp-life";

export interface WorldController {
  engine: Engine;
  scene: Scene;
  camera: ArcRotateCamera;
  startWalk: (resume?: boolean) => void;
  inspectArk: () => boolean;
  setArkView: (view: ArkView) => void;
  setWalkPaused: (paused: boolean) => void;
  setWalkInput: (strafe: number, forward: number) => void;
  goToStation: (index: number) => void;
  overview: () => void;
  viewCamp: () => void;
  setCampMoving: (moving: boolean) => void;
  getCampMoving: () => boolean;
  getCampStatus: () => string;
  setCutaway: (enabled: boolean) => void;
  getCutaway: () => boolean;
  setNight: (enabled: boolean) => void;
  getNight: () => boolean;
  setQuality: (level: QualityLevel) => void;
  getQuality: () => QualityLevel;
  onStationPicked: (listener: (index: number) => void) => void;
  onProximityChanged: (listener: (index: number | null) => void) => void;
  onHeadingChanged: (listener: (degrees: number, label: string) => void) => void;
  dispose: () => void;
}

interface BuildResult {
  cutawayMeshes: Mesh[];
  veilMeshes: Mesh[];
  shadowCasters: AbstractMesh[];
  markers: Mesh[];
  warmLights: PointLight[];
  flameMeshes: Mesh[];
  incenseSmoke: ParticleSystem;
}

type ProgressReporter = (progress: number, status: string) => void;

const GOLDEN = new Color3(1, 0.66, 0.28);
const TENT_FRONT_X = SANCTUARY.frontX;
const TENT_BACK_X = SANCTUARY.backX;
const VEIL_X = SANCTUARY.veilX;
const MOST_HOLY_CENTER_X = SANCTUARY.arkCenterX;
const INCENSE_ALTAR_X = SANCTUARY.incenseX;

function seededRandom(seed = 20260901): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function box(
  scene: Scene,
  name: string,
  size: [number, number, number],
  position: [number, number, number],
  material: PBRMaterial,
  parent?: TransformNode,
): Mesh {
  const mesh = MeshBuilder.CreateBox(name, { width: size[0], height: size[1], depth: size[2] }, scene);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.material = material;
  mesh.receiveShadows = true;
  if (parent) mesh.parent = parent;
  return mesh;
}

function cylinder(
  scene: Scene,
  name: string,
  options: Parameters<typeof MeshBuilder.CreateCylinder>[1],
  position: [number, number, number],
  material: PBRMaterial,
  parent?: TransformNode,
): Mesh {
  const mesh = MeshBuilder.CreateCylinder(name, options, scene);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.material = material;
  mesh.receiveShadows = true;
  if (parent) mesh.parent = parent;
  return mesh;
}

function makeTentMesh(scene: Scene, name: string, length: number, width: number, height: number): Mesh {
  const lx = length / 2;
  const wz = width / 2;
  const positions = [
    -lx, 0, -wz, -lx, 0, wz, -lx, height, 0,
    lx, 0, -wz, lx, 0, wz, lx, height, 0,
  ];
  const indices = [
    0, 3, 5, 0, 5, 2,
    1, 2, 5, 1, 5, 4,
    0, 2, 1,
    3, 4, 5,
  ];
  const normals: number[] = [];
  VertexData.ComputeNormals(positions, indices, normals);
  const vertexData = new VertexData();
  vertexData.positions = positions;
  vertexData.indices = indices;
  vertexData.normals = normals;
  vertexData.uvs = [0, 0, 0, 1, 0.5, 0.5, 1, 0, 1, 1, 0.5, 0.5];
  const mesh = new Mesh(name, scene);
  vertexData.applyToMesh(mesh);
  mesh.receiveShadows = true;
  return mesh;
}

function shapeTerrain(ground: Mesh): void {
  const positions = ground.getVerticesData(VertexBuffer.PositionKind);
  if (positions) {
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i];
      const z = positions[i + 2];
      const distance = Math.hypot(x, z);
      const fade = Math.max(0, Math.min(1, (distance - 52) / 58));
      const dune =
        Math.sin(x * 0.045 + Math.cos(z * 0.018) * 2.2) * 2.6 +
        Math.cos(z * 0.034 - x * 0.012) * 1.7 +
        Math.sin((x + z) * 0.017) * 2.1;
      positions[i + 1] = dune * fade * fade - 0.18;
    }
    ground.updateVerticesData(VertexBuffer.PositionKind, positions);
    ground.refreshBoundingInfo();
  }
}

function makeTerrain(scene: Scene, materials: MishkanMaterials, shadows: AbstractMesh[]): Mesh {
  const size = { width: SCENE_CONFIG.worldSize, height: SCENE_CONFIG.worldSize, updatable: true };
  const ground = MeshBuilder.CreateGround("wilderness-ground", { ...size, subdivisions: 128 }, scene);
  shapeTerrain(ground);
  ground.convertToFlatShadedMesh();
  // The render surface is unindexed for flat shading. Keep an indexed, lower
  // resolution collision surface with the same elevation function for walking.
  const floorProxy = MeshBuilder.CreateGround("wilderness-walk-surface", { ...size, subdivisions: 48 }, scene);
  shapeTerrain(floorProxy);
  floorProxy.isVisible = false;
  floorProxy.isPickable = false;
  floorProxy.checkCollisions = true;
  ground.material = materials.ground;
  ground.receiveShadows = true;
  shadows.push(ground);
  return ground;
}

function makeCourtyard(
  scene: Scene,
  materials: MishkanMaterials,
  root: TransformNode,
  shadows: AbstractMesh[],
): void {
  const halfLength = SCENE_CONFIG.courtyardLength / 2;
  const halfWidth = SCENE_CONFIG.courtyardWidth / 2;
  const height = SCENE_CONFIG.courtyardHeight;
  const bay = 5 * CUBIT;
  const curtainY = height / 2 + 0.04;

  const addCurtain = (name: string, x: number, z: number, widthX: number, depthZ: number, material = materials.linen) => {
    const panel = box(scene, name, [widthX, height, depthZ], [x, curtainY, z], material, root);
    shadows.push(panel);
    return panel;
  };
  const addPost = (name: string, x: number, z: number) => {
    const post = cylinder(scene, name, { height: height + 0.35, diameter: 0.095, tessellation: 12 }, [x, (height + 0.35) / 2, z], materials.silver, root);
    const base = cylinder(scene, `${name}-base`, { height: 0.16, diameterTop: 0.18, diameterBottom: 0.3, tessellation: 12 }, [x, 0.08, z], materials.bronze, root);
    shadows.push(post, base);
  };

  for (let i = 0; i < 20; i += 1) {
    const x = -halfLength + bay * (i + 0.5);
    addCurtain(`north-curtain-${i}`, x, -halfWidth, bay - 0.045, 0.075);
    addCurtain(`south-curtain-${i}`, x, halfWidth, bay - 0.045, 0.075);
  }
  for (let i = 0; i <= 20; i += 1) {
    const x = -halfLength + bay * i;
    addPost(`north-post-${i}`, x, -halfWidth);
    addPost(`south-post-${i}`, x, halfWidth);
  }
  for (let i = 0; i < 10; i += 1) {
    const z = -halfWidth + bay * (i + 0.5);
    addCurtain(`west-curtain-${i}`, -halfLength, z, 0.075, bay - 0.045);
    if (Math.abs(z) > 4.45) addCurtain(`east-curtain-${i}`, halfLength, z, 0.075, bay - 0.045);
  }
  for (let i = 0; i <= 10; i += 1) {
    const z = -halfWidth + bay * i;
    addPost(`west-post-${i}`, -halfLength, z);
    if (Math.abs(z) > 4.46) addPost(`east-post-${i}`, halfLength, z);
  }

  // Exodus 27:16 gives a 20-cubit embroidered screen on four posts. The text
  // does not make four monochrome panels, so every fold carries all named dyes.
  const gatePostZ = [-4.45, -1.485, 1.485, 4.45];
  gatePostZ.forEach((z, index) => addPost(`gate-post-${index}`, halfLength, z));
  shadows.push(...createHanging(scene, "gate", halfLength - 0.04, gatePostZ, height, materials.entranceScreen, root));

  const perimeter = box(scene, "courtyard-border", [SCENE_CONFIG.courtyardLength + 0.55, 0.06, SCENE_CONFIG.courtyardWidth + 0.55], [0, -0.05, 0], materials.linenWarm, root);
  perimeter.visibility = 0.16;
  perimeter.receiveShadows = true;
}

function makeMainTent(
  scene: Scene,
  materials: MishkanMaterials,
  root: TransformNode,
  shadows: AbstractMesh[],
  cutaway: Mesh[],
  veilMeshes: Mesh[],
): void {
  const centerX = -13.35;
  const frontX = TENT_FRONT_X;
  const backX = TENT_BACK_X;
  const halfWidth = SCENE_CONFIG.tentWidth / 2;
  const height = SCENE_CONFIG.tentHeight;

  const boardWidth = 1.5 * CUBIT;
  for (let i = 0; i < 20; i += 1) {
    const x = backX + boardWidth / 2 + i * boardWidth;
    const north = box(scene, `north-board-${i}`, [boardWidth - 0.025, height, 0.14], [x, height / 2, -halfWidth + 0.08], materials.goldSoft, root);
    const south = box(scene, `south-board-${i}`, [boardWidth - 0.025, height, 0.14], [x, height / 2, halfWidth - 0.08], materials.goldSoft, root);
    shadows.push(north, south);
    cutaway.push(south);
  }
  for (let i = 0; i < 7; i += 1) {
    const z = -halfWidth + boardWidth / 2 + i * boardWidth;
    const back = box(scene, `back-board-${i}`, [0.14, height, boardWidth - 0.025], [backX + 0.08, height / 2, z], materials.goldSoft, root);
    shadows.push(back);
  }

  const roofNorth = box(scene, "outer-cover-north", [SCENE_CONFIG.tentLength + 0.65, 0.2, halfWidth + 0.25], [centerX, height + 0.2, -halfWidth / 2], materials.leather, root);
  const roofSouth = box(scene, "outer-cover-south", [SCENE_CONFIG.tentLength + 0.65, 0.2, halfWidth + 0.25], [centerX, height + 0.2, halfWidth / 2], materials.ramLeather, root);
  roofNorth.rotation.x = -0.07;
  roofSouth.rotation.x = 0.07;
  shadows.push(roofNorth, roofSouth);
  cutaway.push(roofSouth);

  const goatLayer = box(scene, "goat-hair-layer", [SCENE_CONFIG.tentLength + 0.35, 0.11, SCENE_CONFIG.tentWidth + 0.22], [centerX, height + 0.03, 0], materials.linenWarm, root);
  goatLayer.visibility = 0.85;
  shadows.push(goatLayer);
  cutaway.push(goatLayer);

  const doorPosts = Array.from({ length: 5 }, (_, i) => -halfWidth + halfWidth * i / 2);
  const doorPanels = createHanging(scene, "door", frontX - 0.03, doorPosts, height, materials.entranceScreen, root);
  shadows.push(...doorPanels);
  cutaway.push(...doorPanels);
  for (let i = 0; i < 5; i += 1) {
    const post = cylinder(scene, `tent-door-post-${i}`, { height: height, diameter: 0.09, tessellation: 12 }, [frontX + 0.05, height / 2, -halfWidth + (SCENE_CONFIG.tentWidth / 4) * i], materials.gold, root);
    const base = cylinder(scene, `tent-door-base-${i}`, { height: 0.16, diameterTop: 0.16, diameterBottom: 0.28, tessellation: 12 }, [frontX + 0.05, 0.08, -halfWidth + (SCENE_CONFIG.tentWidth / 4) * i], materials.bronze, root);
    shadows.push(post, base);
  }

  const veilX = VEIL_X;
  const veilPosts = Array.from({ length: 4 }, (_, i) => -halfWidth + 2 * halfWidth * i / 3);
  const innerPanels = createHanging(scene, "veil", veilX, veilPosts, height, materials.veilWoven, root);
  shadows.push(...innerPanels);
  veilMeshes.push(...innerPanels);
  for (let i = 0; i < 4; i += 1) {
    const z = -halfWidth + (SCENE_CONFIG.tentWidth / 3) * i;
    const post = cylinder(scene, `veil-post-${i}`, { height, diameter: 0.085, tessellation: 12 }, [veilX + 0.045, height / 2, z], materials.gold, root);
    const base = cylinder(scene, `veil-silver-base-${i}`, { height: 0.15, diameterTop: 0.15, diameterBottom: 0.27, tessellation: 12 }, [veilX + 0.045, 0.075, z], materials.silver, root);
    shadows.push(post, base);
  }

  const floor = box(scene, "tent-floor", [SCENE_CONFIG.tentLength - 0.15, 0.07, SCENE_CONFIG.tentWidth - 0.16], [centerX, SANCTUARY.floorTopY - 0.035, 0], materials.linenWarm, root);
  floor.receiveShadows = true;
}

function makeBronzeAltar(scene: Scene, m: MishkanMaterials, root: TransformNode, shadows: AbstractMesh[], flames: Mesh[], warmLights: PointLight[]): void {
  const altar = new TransformNode("bronze-altar", scene);
  altar.parent = root;
  altar.position.set(5.2, 0, 0);
  const size = 5 * CUBIT;
  const height = 3 * CUBIT;
  const wall = 0.16;
  const sides = [
    box(scene, "altar-n", [size, height, wall], [0, height / 2, -size / 2], m.bronze, altar),
    box(scene, "altar-s", [size, height, wall], [0, height / 2, size / 2], m.bronze, altar),
    box(scene, "altar-w", [wall, height, size], [-size / 2, height / 2, 0], m.bronze, altar),
    box(scene, "altar-e", [wall, height, size], [size / 2, height / 2, 0], m.bronze, altar),
  ];
  shadows.push(...sides);
  const grate = box(scene, "altar-grate", [size - 0.22, 0.08, size - 0.22], [0, height - 0.24, 0], m.bronzeDark, altar);
  shadows.push(grate);
  for (let x = -0.65; x <= 0.65; x += 0.32) {
    for (let z = -0.65; z <= 0.65; z += 0.32) {
      const coal = MeshBuilder.CreateSphere("altar-coal", { diameter: 0.23, segments: 8 }, scene);
      coal.position.set(x, height - 0.12 + Math.sin((x + z) * 7) * 0.035, z);
      coal.scaling.y = 0.55;
      coal.material = m.coal;
      coal.parent = altar;
      flames.push(coal);
    }
  }
  for (const [x, z] of [[-size / 2, -size / 2], [-size / 2, size / 2], [size / 2, -size / 2], [size / 2, size / 2]] as [number, number][]) {
    const horn = cylinder(scene, "altar-horn", { height: 0.48, diameterTop: 0.06, diameterBottom: 0.28, tessellation: 10 }, [x, height + 0.18, z], m.bronze, altar);
    shadows.push(horn);
  }
  const light = new PointLight("altar-fire-light", new Vector3(5.2, height + 0.65, 0), scene);
  light.diffuse = new Color3(1, 0.27, 0.035);
  light.intensity = 11;
  light.range = 9;
  warmLights.push(light);
}

function makeLaver(scene: Scene, m: MishkanMaterials, root: TransformNode, shadows: AbstractMesh[]): void {
  const node = new TransformNode("bronze-laver", scene);
  node.parent = root;
  node.position.set(0.2, 0, 0);
  const stem = cylinder(scene, "laver-stem", { height: 0.58, diameterTop: 0.34, diameterBottom: 0.58, tessellation: 32 }, [0, 0.29, 0], m.bronze, node);
  const basin = cylinder(scene, "laver-basin", { height: 0.34, diameterTop: 1.18, diameterBottom: 0.58, tessellation: 48 }, [0, 0.72, 0], m.bronze, node);
  const rim = MeshBuilder.CreateTorus("laver-rim", { diameter: 1.16, thickness: 0.075, tessellation: 48 }, scene);
  rim.position.y = 0.9;
  rim.material = m.bronze;
  rim.parent = node;
  const water = cylinder(scene, "laver-water", { height: 0.025, diameter: 1.03, tessellation: 48 }, [0, 0.905, 0], m.water, node);
  shadows.push(stem, basin, rim, water);
}

function makeMenorah(scene: Scene, m: MishkanMaterials, root: TransformNode, shadows: AbstractMesh[], warmLights: PointLight[]): void {
  const node = new TransformNode("menorah", scene);
  node.parent = root;
  node.position.set(-11.1, 0, 1.28);
  const base = cylinder(scene, "menorah-base", { height: 0.13, diameterTop: 0.46, diameterBottom: 0.7, tessellation: 32 }, [0, 0.065, 0], m.gold, node);
  shadows.push(base);
  const topY = 1.43;
  const centralPath = [new Vector3(0, 0.12, 0), new Vector3(0, topY, 0)];
  const central = MeshBuilder.CreateTube("menorah-central-shaft", { path: centralPath, radius: 0.042, tessellation: 12 }, scene);
  central.material = m.gold;
  central.parent = node;
  shadows.push(central);

  const branchSpecs = [
    { offset: -0.68, startY: 0.42 },
    { offset: -0.46, startY: 0.64 },
    { offset: -0.24, startY: 0.86 },
    { offset: 0.24, startY: 0.86 },
    { offset: 0.46, startY: 0.64 },
    { offset: 0.68, startY: 0.42 },
  ];

  const lampTops: Vector3[] = [new Vector3(0, topY, 0)];
  branchSpecs.forEach(({ offset, startY }, index) => {
    const path: Vector3[] = [];
    for (let i = 0; i <= 12; i += 1) {
      const t = i / 12;
      const x = offset * Math.sin(t * Math.PI * 0.5);
      const y = startY + (topY - startY) * (0.72 * t + 0.28 * t * t);
      path.push(new Vector3(x, y, 0));
    }
    const tube = MeshBuilder.CreateTube(`menorah-branch-${index}`, { path, radius: 0.035, tessellation: 10 }, scene);
    tube.material = m.gold;
    tube.parent = node;
    shadows.push(tube);
    [4, 7, 10].forEach((pathIndex, ornamentIndex) => {
      const blossom = MeshBuilder.CreateSphere(`menorah-almond-${index}-${ornamentIndex}`, { diameter: 0.105, segments: 10 }, scene);
      blossom.position.copyFrom(path[pathIndex]);
      blossom.scaling.set(1.08, 0.62, 1.08);
      blossom.material = m.gold;
      blossom.parent = node;
      shadows.push(blossom);
    });
    lampTops.push(path.at(-1)!.clone());
  });

  [0.38, 0.68, 0.98, 1.25].forEach((y, index) => {
    const blossom = MeshBuilder.CreateSphere(`menorah-shaft-almond-${index}`, { diameter: 0.115, segments: 10 }, scene);
    blossom.position.set(0, y, 0);
    blossom.scaling.y = 0.62;
    blossom.material = m.gold;
    blossom.parent = node;
    shadows.push(blossom);
  });

  lampTops.sort((a, b) => a.x - b.x).forEach((top, index) => {
    const cup = cylinder(scene, `menorah-cup-${index}`, { height: 0.075, diameterTop: 0.2, diameterBottom: 0.105, tessellation: 16 }, [top.x, top.y + 0.025, 0], m.gold, node);
    shadows.push(cup);
    const flame = MeshBuilder.CreateSphere(`menorah-flame-${index}`, { diameter: 0.085, segments: 10 }, scene);
    flame.scaling.y = 1.9;
    flame.position.set(top.x, top.y + 0.14, 0);
    flame.material = m.flame;
    flame.parent = node;
  });
  const light = new PointLight("menorah-light", new Vector3(-11.1, 1.7, 1.28), scene);
  light.diffuse = new Color3(1, 0.52, 0.16);
  light.intensity = 5;
  light.range = 7;
  warmLights.push(light);
}

function makeBreadTable(scene: Scene, m: MishkanMaterials, root: TransformNode, shadows: AbstractMesh[]): void {
  const node = new TransformNode("bread-table", scene);
  node.parent = root;
  node.position.set(-11.1, 0, -1.28);
  const top = box(scene, "table-top", [2 * CUBIT, 0.11, CUBIT], [0, 1.5 * CUBIT, 0], m.goldSoft, node);
  shadows.push(top);
  for (const [x, z] of [[-0.36, -0.14], [-0.36, 0.14], [0.36, -0.14], [0.36, 0.14]] as [number, number][]) {
    const leg = cylinder(scene, "table-leg", { height: 0.62, diameter: 0.07, tessellation: 10 }, [x, 0.32, z], m.goldSoft, node);
    shadows.push(leg);
  }
  for (const x of [-0.35, 0.35]) {
    for (const z of [-0.27, 0.27]) {
      const ring = MeshBuilder.CreateTorus("table-ring", { diameter: 0.115, thickness: 0.022, tessellation: 16 }, scene);
      ring.position.set(x, 0.56, z);
      ring.rotation.x = Math.PI / 2;
      ring.material = m.gold;
      ring.parent = node;
      shadows.push(ring);
    }
  }
  for (const z of [-0.27, 0.27]) {
    const pole = cylinder(scene, "table-pole", { height: 1.42, diameter: 0.045, tessellation: 10 }, [0, 0.56, z], m.goldSoft, node);
    pole.rotation.z = Math.PI / 2;
    shadows.push(pole);
  }
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < 6; i += 1) {
      const bread = MeshBuilder.CreateSphere("showbread", { diameter: 0.17, segments: 12 }, scene);
      bread.position.set(-0.34 + i * 0.135, 0.75 + row * 0.085, row === 0 ? -0.15 : 0.15);
      bread.scaling.set(1, 0.38, 0.7);
      bread.material = m.bread;
      bread.parent = node;
      shadows.push(bread);
    }
  }
}

function makeIncenseAltar(scene: Scene, m: MishkanMaterials, root: TransformNode, shadows: AbstractMesh[], warmLights: PointLight[]): void {
  const node = new TransformNode("incense-altar", scene);
  node.parent = root;
  node.position.set(INCENSE_ALTAR_X, 0, 0);
  const body = box(scene, "incense-body", [CUBIT, 2 * CUBIT, CUBIT], [0, CUBIT, 0], m.goldSoft, node);
  const top = box(scene, "incense-top", [CUBIT + 0.12, 0.08, CUBIT + 0.12], [0, 2 * CUBIT + 0.02, 0], m.gold, node);
  shadows.push(body, top);
  for (const x of [-CUBIT / 2, CUBIT / 2]) {
    for (const z of [-CUBIT / 2, CUBIT / 2]) {
      const horn = cylinder(scene, "incense-horn", { height: 0.18, diameterTop: 0.026, diameterBottom: 0.095, tessellation: 9 }, [x, 2 * CUBIT + 0.12, z], m.gold, node);
      shadows.push(horn);
    }
  }
  const ember = cylinder(scene, "incense-ember", { height: 0.035, diameter: 0.25, tessellation: 20 }, [0, 2 * CUBIT + 0.08, 0], m.coal, node);
  shadows.push(ember);
  const light = new PointLight("incense-light", new Vector3(INCENSE_ALTAR_X, 1.15, 0), scene);
  light.diffuse = new Color3(1, 0.42, 0.12);
  light.intensity = 1.2;
  light.range = 3.2;
  warmLights.push(light);
}

export function makeArk(scene: Scene, m: MishkanMaterials, root: TransformNode, shadows: AbstractMesh[], warmLights: PointLight[]): void {
  const node = new TransformNode("ark", scene);
  node.parent = root;
  node.position.set(MOST_HOLY_CENTER_X, SANCTUARY.floorTopY, 0);
  // Inner-room placement is textual; exact centre and long axis remain provisional.
  node.rotation.y = ARK_GEOMETRY.longAxisYaw;
  node.metadata = { claimIds: ["ark.placement", "ark.axis"], contentVersion: RECONSTRUCTION.version };
  const arkLength = ARK_GEOMETRY.length;
  const arkWidth = ARK_GEOMETRY.width;
  const arkHeight = ARK_GEOMETRY.height;
  const body = box(scene, "ark-acacia-overlaid-inside-and-out", [arkLength, arkHeight, arkWidth], [0, arkHeight / 2, 0], m.goldLeaf, node);
  body.metadata = { claimIds: ["ark.body-dimensions", "ark.material"], placeholder: "solid-exterior-only" };
  const lidY = arkHeight + ARK_GEOMETRY.coverThickness / 2;
  const lid = box(scene, "pure-gold-atonement-cover", [ARK_GEOMETRY.coverLength, ARK_GEOMETRY.coverThickness, ARK_GEOMETRY.coverWidth], [0, lidY, 0], m.goldLeaf, node);
  lid.metadata = { claimIds: ["ark.cover-dimensions", "ark.joinery"] };
  shadows.push(body, lid);

  // The gold moulding is named in Exodus 25:11; the exact profile is not.
  const mouldingY = arkHeight - 0.015;
  const mouldings = [
    box(scene, "ark-moulding-north", [arkLength + 0.09, 0.085, 0.055], [0, mouldingY, -arkWidth / 2 - 0.018], m.gold, node),
    box(scene, "ark-moulding-south", [arkLength + 0.09, 0.085, 0.055], [0, mouldingY, arkWidth / 2 + 0.018], m.gold, node),
    box(scene, "ark-moulding-west", [0.055, 0.085, arkWidth + 0.08], [-arkLength / 2 - 0.018, mouldingY, 0], m.gold, node),
    box(scene, "ark-moulding-east", [0.055, 0.085, arkWidth + 0.08], [arkLength / 2 + 0.018, mouldingY, 0], m.gold, node),
  ];
  shadows.push(...mouldings);

  const makeCherub = (side: -1 | 1) => {
    const bodyX = side * 0.38;
    const torso = MeshBuilder.CreateIcoSphere(`cherub-${side}-guardian-body`, { radius: 0.15, subdivisions: 2 }, scene);
    torso.position.set(bodyX, lidY + 0.15, 0);
    torso.scaling.set(1.25, 0.62, 0.88);
    torso.material = m.goldLeaf;
    torso.parent = node;

    const chest = MeshBuilder.CreateIcoSphere(`cherub-${side}-chest`, { radius: 0.105, subdivisions: 2 }, scene);
    chest.position.set(side * 0.31, lidY + 0.25, 0);
    chest.scaling.set(0.72, 1.15, 0.84);
    chest.material = m.goldLeaf;
    chest.parent = node;

    const neck = cylinder(scene, `cherub-${side}-neck`, { height: 0.16, diameterTop: 0.085, diameterBottom: 0.12, tessellation: 10 }, [side * 0.28, lidY + 0.34, 0], m.goldLeaf, node);
    neck.rotation.z = side * 0.22;
    const head = MeshBuilder.CreateIcoSphere(`cherub-${side}-inward-facing-head`, { radius: 0.088, subdivisions: 2 }, scene);
    head.position.set(side * 0.245, lidY + 0.425, 0);
    head.scaling.set(0.84, 1, 0.9);
    head.material = m.goldLeaf;
    head.parent = node;
    const face = MeshBuilder.CreateIcoSphere(`cherub-${side}-abstract-face`, { radius: 0.043, subdivisions: 1 }, scene);
    face.position.set(side * 0.175, lidY + 0.42, 0);
    face.scaling.set(0.8, 0.72, 0.72);
    face.material = m.goldLeaf;
    face.parent = node;

    for (const legX of [0.32, 0.45]) {
      for (const z of [-0.105, 0.105]) {
        const leg = cylinder(scene, `cherub-${side}-leg`, { height: 0.15, diameterTop: 0.045, diameterBottom: 0.06, tessellation: 8 }, [side * legX, lidY + 0.085, z], m.goldLeaf, node);
        shadows.push(leg);
      }
    }

    for (const zSide of [-1, 1] as const) {
      const upper = [
        new Vector3(side * 0.37, lidY + 0.27, zSide * 0.035),
        new Vector3(side * 0.3, lidY + 0.46, zSide * 0.07),
        new Vector3(side * 0.18, lidY + 0.62, zSide * 0.11),
        new Vector3(side * 0.025, lidY + 0.69, zSide * 0.15),
      ];
      const lower = [
        new Vector3(side * 0.4, lidY + 0.22, zSide * 0.1),
        new Vector3(side * 0.32, lidY + 0.38, zSide * 0.16),
        new Vector3(side * 0.2, lidY + 0.5, zSide * 0.225),
        new Vector3(side * 0.055, lidY + 0.57, zSide * 0.29),
      ];
      const wing = MeshBuilder.CreateRibbon(`cherub-${side}-raised-wing-${zSide}`, {
        pathArray: [upper, lower],
        sideOrientation: Mesh.DOUBLESIDE,
      }, scene);
      wing.material = m.goldLeaf;
      wing.parent = node;
      shadows.push(wing);

      for (let featherIndex = 0; featherIndex < 4; featherIndex += 1) {
        const t = featherIndex / 3;
        const feather = MeshBuilder.CreateTube(`cherub-${side}-wing-feather-${zSide}-${featherIndex}`, {
          path: [
            new Vector3(side * (0.39 - t * 0.015), lidY + 0.24 + t * 0.02, zSide * (0.085 + t * 0.01)),
            new Vector3(side * (0.31 - t * 0.035), lidY + 0.4 + t * 0.045, zSide * (0.14 + t * 0.025)),
            new Vector3(side * (0.07 + (1 - t) * 0.06), lidY + 0.58 + t * 0.075, zSide * (0.22 + t * 0.055)),
          ],
          radius: 0.012,
          tessellation: 7,
          cap: Mesh.CAP_ALL,
        }, scene);
        feather.material = m.gold;
        feather.parent = node;
        shadows.push(feather);
      }
    }
    shadows.push(torso, chest, neck, head, face);
  };

  makeCherub(-1);
  makeCherub(1);
  const ringY = arkHeight * ARK_GEOMETRY.ringHeightFraction;
  const poleOffsets = [-1, 1].map((side) => side * (arkWidth / 2 + ARK_GEOMETRY.ringOffset));
  for (const x of [-arkLength / 2 + 0.095, arkLength / 2 - 0.095]) {
    for (const z of poleOffsets) {
      const ring = MeshBuilder.CreateTorus("ark-ring", { diameter: ARK_GEOMETRY.ringDiameter, thickness: ARK_GEOMETRY.ringTube, tessellation: 32 }, scene);
      ring.position.set(x, ringY, z);
      // Torus aperture normal starts at +Y; rotate it onto the pole's local X.
      ring.rotation.z = Math.PI / 2;
      ring.material = m.gold;
      ring.parent = node;
      ring.metadata = { claimIds: ["ark.rings-poles", "ark.ring-location", "ark.joinery"] };
      // T3 mounting ear bridges the gold ring to the body without crossing the pole.
      const mount = box(scene, "ark-ring-mount", [0.04, 0.05, 0.04], [x, ringY, Math.sign(z) * (arkWidth / 2 + 0.01)], m.gold, node);
      mount.metadata = { claimIds: ["ark.joinery"] };
      shadows.push(ring, mount);
    }
  }
  poleOffsets.forEach((z, index) => {
    const pole = cylinder(scene, `ark-gold-overlaid-acacia-pole-${index}`, { height: ARK_GEOMETRY.poleLength, diameter: ARK_GEOMETRY.poleDiameter, tessellation: 24 }, [0, ringY, z], m.goldLeaf, node);
    pole.rotation.z = Math.PI / 2;
    pole.metadata = { claimIds: ["ark.rings-poles", "ark.axis", "ark.joinery"] };
    shadows.push(pole);
  });
  const light = new PointLight("ark-fill-light", new Vector3(MOST_HOLY_CENTER_X + 1.1, 2.15, 2.2), scene);
  light.diffuse = new Color3(1, 0.56, 0.24);
  light.intensity = 1.6;
  light.range = 5.5;
  warmLights.push(light);
}

function makePriest(scene: Scene, m: MishkanMaterials, root: TransformNode, shadows: AbstractMesh[]): void {
  const node = new TransformNode("high-priest", scene);
  node.parent = root;
  node.position.set(-4.5, 0, 3.1);
  const robe = cylinder(scene, "priest-robe", { height: 1.35, diameterTop: 0.34, diameterBottom: 0.62, tessellation: 24 }, [0, 0.68, 0], m.linen, node);
  const mantle = cylinder(scene, "priest-mantle", { height: 0.65, diameterTop: 0.36, diameterBottom: 0.46, tessellation: 24 }, [0, 1.2, 0], m.gateBlue, node);
  const skin = m.bread.clone("skin-pbr");
  skin.albedoColor = new Color3(0.51, 0.28, 0.16);
  skin.roughness = 0.72;
  const head = MeshBuilder.CreateSphere("priest-head", { diameter: 0.28, segments: 18 }, scene);
  head.position.y = 1.68;
  head.material = skin;
  head.parent = node;
  const breastplate = box(scene, "priest-breastplate", [0.34, 0.34, 0.045], [0, 1.34, 0.235], m.goldSoft, node);
  const gemColors = [
    new Color3(0.73, 0.09, 0.045), new Color3(0.93, 0.48, 0.08), new Color3(0.88, 0.76, 0.28),
    new Color3(0.08, 0.44, 0.6), new Color3(0.12, 0.53, 0.35), new Color3(0.62, 0.13, 0.18),
    new Color3(0.12, 0.2, 0.64), new Color3(0.46, 0.2, 0.63), new Color3(0.76, 0.42, 0.12),
    new Color3(0.18, 0.58, 0.55), new Color3(0.74, 0.72, 0.67), new Color3(0.28, 0.19, 0.12),
  ];
  gemColors.forEach((color, index) => {
    const material = new PBRMaterial(`breastpiece-gem-${index}`, scene);
    material.albedoColor = color;
    material.metallic = 0.08;
    material.roughness = 0.16;
    material.environmentIntensity = 1.35;
    const gem = MeshBuilder.CreateSphere(`breastpiece-stone-${index + 1}`, { diameter: 0.061, segments: 10 }, scene);
    gem.position.set(-0.105 + (index % 3) * 0.105, 1.445 - Math.floor(index / 3) * 0.073, 0.268);
    gem.scaling.z = 0.42;
    gem.material = material;
    gem.parent = node;
    shadows.push(gem);
  });
  const turban = cylinder(scene, "priest-turban", { height: 0.16, diameter: 0.31, tessellation: 20 }, [0, 1.84, 0], m.linen, node);
  shadows.push(robe, mantle, head, breastplate, turban);
}

function makeCampAndLandscape(scene: Scene, m: MishkanMaterials, root: TransformNode, shadows: AbstractMesh[]): void {
  const random = seededRandom();
  makeDistantLandscape(scene, root);
  const tentColors = [m.leather, m.linenWarm, m.ramLeather];
  for (let tribe = 0; tribe < 12; tribe += 1) {
    const angle = (tribe / 12) * Math.PI * 2;
    const cx = Math.cos(angle) * 56;
    const cz = Math.sin(angle) * 46;
    for (let i = 0; i < 7; i += 1) {
      const tent = makeTentMesh(scene, `camp-tent-${tribe}-${i}`, 3.8 + random() * 1.4, 2.6 + random() * 0.8, 1.7 + random() * 0.35);
      tent.position.set(cx + (random() - 0.5) * 14, -0.08, cz + (random() - 0.5) * 10);
      tent.rotation.y = angle + Math.PI / 2 + (random() - 0.5) * 0.4;
      tent.material = tentColors[(tribe + i) % tentColors.length];
      tent.parent = root;
      shadows.push(tent);
    }
  }

  for (let i = 0; i < 54; i += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 48 + random() * 76;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.abs(x) < 42 && Math.abs(z) < 28) continue;
    const rock = MeshBuilder.CreateIcoSphere(`desert-rock-${i}`, { radius: 0.65 + random() * 1.45, subdivisions: 2 }, scene);
    rock.position.set(x, -0.12, z);
    rock.scaling.set(1.1 + random() * 1.2, 0.35 + random() * 0.5, 0.75 + random() * 0.9);
    rock.rotation.set(random(), random() * Math.PI, random() * 0.4);
    rock.material = m.stone;
    rock.parent = root;
    rock.receiveShadows = true;
    shadows.push(rock);
  }

}

function makeStationMarkers(scene: Scene, root: TransformNode, markers: Mesh[]): void {
  const markerMaterial = new PBRMaterial("station-marker-pbr", scene);
  markerMaterial.albedoColor = GOLDEN;
  markerMaterial.emissiveColor = new Color3(0.85, 0.37, 0.07);
  markerMaterial.metallic = 0.55;
  markerMaterial.roughness = 0.22;

  STATIONS.forEach((station, index) => {
    const marker = MeshBuilder.CreateTorus(`station-marker-${station.key}`, { diameter: 0.36, thickness: 0.025, tessellation: 28 }, scene);
    marker.position.set(station.position[0], station.position[1], station.position[2]);
    marker.rotation.x = Math.PI / 2;
    marker.material = markerMaterial;
    marker.metadata = { stationIndex: index, baseY: station.position[1] };
    marker.isPickable = true;
    marker.parent = root;
    markers.push(marker);
  });
}

function makeParticles(scene: Scene, profile: RenderProfile): ParticleSystem {
  const particleTexture = new Texture("./assets/particle-soft.svg", scene);

  const dust = new ParticleSystem("desert-dust", profile.dustCapacity, scene);
  dust.particleTexture = particleTexture;
  dust.emitter = new Vector3(0, 5, 0);
  dust.minEmitBox = new Vector3(-80, -3, -70);
  dust.maxEmitBox = new Vector3(80, 10, 70);
  dust.color1 = new Color4(0.88, 0.71, 0.44, 0.14);
  dust.color2 = new Color4(0.7, 0.54, 0.33, 0.04);
  dust.colorDead = new Color4(0.5, 0.4, 0.28, 0);
  dust.minSize = 0.035;
  dust.maxSize = 0.16;
  dust.minLifeTime = 5;
  dust.maxLifeTime = 11;
  dust.emitRate = profile.dustCapacity * 0.12;
  dust.direction1 = new Vector3(0.16, 0.01, -0.04);
  dust.direction2 = new Vector3(0.42, 0.06, 0.08);
  dust.minEmitPower = 0.08;
  dust.maxEmitPower = 0.34;
  dust.gravity = new Vector3(0, -0.005, 0);
  dust.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  dust.start();

  const smoke = new ParticleSystem("incense-smoke", 120, scene);
  smoke.particleTexture = particleTexture;
  smoke.emitter = new Vector3(INCENSE_ALTAR_X, 1.08, 0);
  smoke.minEmitBox = new Vector3(-0.03, 0, -0.03);
  smoke.maxEmitBox = new Vector3(0.03, 0.02, 0.03);
  smoke.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  smoke.color1 = new Color4(0.64, 0.61, 0.55, 0.16);
  smoke.color2 = new Color4(0.43, 0.42, 0.4, 0.06);
  smoke.colorDead = new Color4(0.36, 0.35, 0.34, 0);
  smoke.minSize = 0.055;
  smoke.maxSize = 0.19;
  smoke.minLifeTime = 2.4;
  smoke.maxLifeTime = 5.2;
  smoke.emitRate = profile.level === "mobile" ? 4 : 10;
  smoke.direction1 = new Vector3(-0.025, 0.34, -0.025);
  smoke.direction2 = new Vector3(0.04, 0.58, 0.04);
  smoke.minEmitPower = 0.35;
  smoke.maxEmitPower = 0.65;
  smoke.gravity = new Vector3(0, 0.018, 0);
  smoke.start();
  return smoke;
}

function buildWorld(scene: Scene, materials: MishkanMaterials, profile: RenderProfile): BuildResult {
  const root = new TransformNode("mishkan-world", scene);
  const cutawayMeshes: Mesh[] = [];
  const veilMeshes: Mesh[] = [];
  const shadowCasters: AbstractMesh[] = [];
  const markers: Mesh[] = [];
  const warmLights: PointLight[] = [];
  const flameMeshes: Mesh[] = [];

  makeTerrain(scene, materials, shadowCasters);
  makeCampAndLandscape(scene, materials, root, shadowCasters);
  makeCourtyard(scene, materials, root, shadowCasters);
  makeMainTent(scene, materials, root, shadowCasters, cutawayMeshes, veilMeshes);
  makeBronzeAltar(scene, materials, root, shadowCasters, flameMeshes, warmLights);
  makeLaver(scene, materials, root, shadowCasters);
  makeMenorah(scene, materials, root, shadowCasters, warmLights);
  makeBreadTable(scene, materials, root, shadowCasters);
  makeIncenseAltar(scene, materials, root, shadowCasters, warmLights);
  makeArk(scene, materials, root, shadowCasters, warmLights);
  makePriest(scene, materials, root, shadowCasters);
  makeStationMarkers(scene, root, markers);
  const incenseSmoke = makeParticles(scene, profile);

  return { cutawayMeshes, veilMeshes, shadowCasters, markers, warmLights, flameMeshes, incenseSmoke };
}

async function loadAuthoredTabernacleShell(
  scene: Scene,
  materials: MishkanMaterials,
  build: BuildResult,
  report: ProgressReporter,
): Promise<boolean> {
  report(53, "载入量化会幕罩棚 GLB…");

  try {
    // Keep the glTF loader out of the initial bundle. The procedural shell below remains
    // a usable fallback if this optional, higher-detail asset cannot be fetched or decoded.
    await import("@babylonjs/loaders/glTF");
    const imported = await SceneLoader.ImportMeshAsync("", "./assets/models/", "tabernacle_shell.glb", scene);
    const importRoot = imported.meshes.find((mesh) => mesh.name === "__root__")
      ?? imported.meshes.find((mesh) => mesh.parent === null);
    if (!importRoot) throw new Error("GLB 未提供可定位的根节点");

    // The GLB's west flap is authored at local -X. Babylon's glTF→LH
    // conversion reflects X; undo that axis reflection in the placement node
    // while retaining the named north/south sides in their correct positions.
    const placement = new TransformNode("shell-east-west-placement", scene);
    placement.parent = scene.getTransformNodeByName("mishkan-world");
    placement.position.x = (TENT_FRONT_X + TENT_BACK_X) / 2;
    placement.scaling.x = -1;
    importRoot.parent = placement;
    importRoot.name = "authored-tabernacle-shell";

    const renderMeshes = imported.meshes.filter((mesh): mesh is Mesh => mesh instanceof Mesh && mesh.getTotalVertices() > 0);
    if (renderMeshes.length < 8) throw new Error(`GLB 有效网格数量异常：${renderMeshes.length}`);

    renderMeshes.forEach((mesh) => {
      const name = mesh.name;
      if (name.startsWith("Cover_")) mesh.material = materials.leather;
      else if (name.startsWith("Ram_")) mesh.material = materials.ramLeather;
      else if (name.startsWith("Goat_")) mesh.material = materials.linenWarm;

      mesh.receiveShadows = true;
      mesh.isPickable = false;
      build.shadowCasters.push(mesh);

      if (
        name.includes("_South")
        && (name.startsWith("Cover_") || name.startsWith("Ram_") || name.startsWith("Goat_") || name.startsWith("Seam_") || name.startsWith("GuyRope_"))
      ) {
        build.cutawayMeshes.push(mesh);
      }
    });

    const fallbackNames = new Set(["outer-cover-north", "outer-cover-south", "goat-hair-layer"]);
    fallbackNames.forEach((name) => scene.getMeshByName(name)?.setEnabled(false));
    for (let index = build.cutawayMeshes.length - 1; index >= 0; index -= 1) {
      if (fallbackNames.has(build.cutawayMeshes[index].name)) build.cutawayMeshes.splice(index, 1);
    }

    report(60, `高细节罩棚就绪（${renderMeshes.length} 个网格）`);
    return true;
  } catch (error) {
    console.warn("高细节罩棚载入失败，继续使用程序化低模兜底。", error);
    report(60, "高细节罩棚不可用，已启用程序化兜底");
    return false;
  }
}

/**
 * Install the independently authored model only after its semantic meshes pass
 * validation. Exported for geometry tests against the real GLB, not the fallback.
 * The caller owns/disposes the container if installation throws.
 */
export function attachAuthoredArk(
  scene: Scene,
  container: AssetContainer,
  shadowCasters: AbstractMesh[],
): TransformNode {
  const worldRoot = scene.getTransformNodeByName("mishkan-world");
  const fallback = scene.getTransformNodeByName("ark");
  const importRoot = container.meshes.find((mesh) => mesh.name === "__root__" && mesh.parent === null);
  if (!worldRoot || !fallback || !importRoot) throw new Error("约柜载入缺少世界、兜底模型或 glTF 根节点");
  if (scene.getTransformNodeByName("authored-ark-placement")) throw new Error("高细节约柜已安装，不重复叠放");

  // glTF deduplication can turn identical rings/poles into InstancedMesh objects.
  // They are renderable AbstractMeshes too; an instanceof Mesh filter loses them.
  const renderMeshes = container.meshes.filter((mesh) => mesh.getTotalVertices() > 0);
  const requiredFamilies = ["Ark_Body_", "Ark_Cover_", "Lion_Left", "Lion_Right", "Wing_Left_", "Wing_Right_"];
  for (const family of requiredFamilies) {
    if (!renderMeshes.some((mesh) => mesh.name.startsWith(family))) throw new Error(`约柜 GLB 缺少 ${family} 网格`);
  }
  const rings = renderMeshes.filter((mesh) => /^Ark_Ring_-?1_-?1$/.test(mesh.name));
  const poles = renderMeshes.filter((mesh) => /^Ark_Pole_-?1$/.test(mesh.name));
  if (rings.length !== 4 || poles.length !== 2) throw new Error("约柜 GLB 应含四个金环与两根主杠（不含安装座及饰圈）");
  const triangles = renderMeshes.reduce((total, mesh) => total + mesh.getTotalIndices() / 3, 0);
  if (!Number.isFinite(triangles) || triangles <= 0 || triangles > 250_000 || renderMeshes.length > 80) {
    throw new Error(`约柜 GLB 超出已分配预算：${renderMeshes.length} 网格、${triangles} 三角面`);
  }

  const placement = new TransformNode("authored-ark-placement", scene);
  placement.parent = worldRoot;
  placement.position.set(SANCTUARY.arkCenterX, SANCTUARY.floorTopY, 0);
  placement.rotation.y = ARK_GEOMETRY.longAxisYaw;
  placement.metadata = {
    asset: "ark_lion_reference_v1.glb",
    claimIds: ["ark.placement", "ark.axis", "ark.cherubim-form"],
    visualBasis: "user-reference-not-excavated-original",
    contentVersion: RECONSTRUCTION.version,
    triangles,
  };

  try {
    container.addAllToScene();
    // Blender exports Z-up to glTF Y-up. Babylon's __root__ additionally carries
    // the RH→LH quaternion + reflection: do not replace/reset either transform.
    importRoot.parent = placement;
    importRoot.name = "authored-ark-gltf-root";
    renderMeshes.forEach((mesh) => {
      mesh.receiveShadows = true;
      mesh.isPickable = false;
      mesh.computeWorldMatrix(true);
    });
  } catch (error) {
    importRoot.parent = null;
    placement.dispose();
    throw error;
  }

  // Commit only after the replacement is installed. Keep the old hierarchy for
  // a recoverable fallback, but never let its invisible meshes cast shadows.
  const fallbackMeshes = new Set(fallback.getChildMeshes());
  fallback.setEnabled(false);
  const retainedCasters = shadowCasters.filter((mesh) => !fallbackMeshes.has(mesh));
  shadowCasters.splice(0, shadowCasters.length, ...retainedCasters, ...renderMeshes);
  scene.metadata = { ...scene.metadata, arkAsset: { status: "authored-ready", meshCount: renderMeshes.length, triangles } };
  return placement;
}

async function loadAuthoredArk(
  scene: Scene,
  build: BuildResult,
  report: ProgressReporter,
): Promise<boolean> {
  report(62, "载入狮面约柜 Blender 模型…");
  let container: AssetContainer | undefined;
  try {
    await import("@babylonjs/loaders/glTF");
    container = await LoadAssetContainerAsync("./assets/models/ark_lion_reference_v1.glb", scene);
    const placement = attachAuthoredArk(scene, container, build.shadowCasters);
    const exhibitMeshes = placement.getChildMeshes().filter((mesh) => mesh.getTotalVertices() > 0);
    // Nearby torches must not occupy the PBR material's limited light slots
    // ahead of its actual exhibit light. Only the Ark is affected by this rig.
    for (const light of scene.lights) {
      if (!["desert-sun", "sky-fill", "ark-fill-light"].includes(light.name)) {
        light.excludedMeshes.push(...exhibitMeshes);
      }
    }
    const fill = scene.getLightByName("ark-fill-light");
    if (fill) {
      fill.includedOnlyMeshes = exhibitMeshes;
      fill.diffuse = new Color3(1, .86, .66);
      fill.specular = new Color3(1, .94, .82);
      fill.intensity = 7;
      // Curatorial fill is an explicit modern viewing aid, not a sacred flame.
      const index = build.warmLights.findIndex((light) => light === fill);
      if (index >= 0) build.warmLights.splice(index, 1);
    }
    const rim = new PointLight("ark-exhibit-rim", new Vector3(SANCTUARY.arkCenterX - .8, 2.5, -1.5), scene);
    rim.includedOnlyMeshes = exhibitMeshes;
    rim.diffuse = new Color3(1, .9, .75);
    rim.specular = new Color3(1, .96, .86);
    rim.intensity = 4;
    rim.range = 5;
    for (const mesh of exhibitMeshes) {
      if (mesh.material instanceof PBRMaterial) {
        mesh.material.maxSimultaneousLights = 4;
        mesh.material.environmentIntensity = 1.35;
      }
    }
  } catch (error) {
    container?.dispose();
    scene.metadata = { ...scene.metadata, arkAsset: { status: "procedural-fallback", reason: String(error) } };
    console.warn("狮面约柜 GLB 载入失败；当前显示程序化旧模型兜底，不是已完成的参考图模型。", error);
    report(62, "狮面模型未加载，暂显示程序化旧模型");
    return false;
  }
  report(62, "狮面约柜模型就绪（用户参考造型）");
  return true;
}

async function loadCc0EnvironmentRocks(
  scene: Scene,
  profile: RenderProfile,
  build: BuildResult,
  report: ProgressReporter,
): Promise<boolean> {
  if (profile.level === "mobile") {
    report(62, "移动档保留轻量程序化岩石");
    return false;
  }

  report(61, "载入 CC0 扫描岩石实例…");
  try {
    // These assets load in parallel with the shell and Ark: each caller must
    // await registration, not rely on another import winning the race.
    await import("@babylonjs/loaders/glTF");
    const imported = await SceneLoader.ImportMeshAsync("", "./assets/models/", "rock_09.glb", scene);
    const source = imported.meshes.find((mesh): mesh is Mesh => mesh instanceof Mesh && mesh.getTotalVertices() > 0);
    if (!source) throw new Error("CC0 岩石缺少有效网格");
    if (source.material instanceof PBRMaterial) {
      source.material.albedoColor = new Color3(0.78, 0.61, 0.43);
      source.material.roughness = 0.92;
      source.material.environmentIntensity = 0.86;
    }

    const random = seededRandom(20260902);
    const instances: AbstractMesh[] = [source];
    for (let index = 1; index < 14; index += 1) {
      instances.push(source.createInstance(`cc0-desert-rock-${index}`));
    }

    instances.forEach((rock, index) => {
      const angle = random() * Math.PI * 2;
      const radius = 72 + random() * 46;
      const scale = 8 + random() * 9;
      rock.name = `cc0-desert-rock-${index}`;
      rock.position.set(Math.cos(angle) * radius, -0.08, Math.sin(angle) * radius);
      rock.rotation.y = random() * Math.PI * 2;
      rock.rotation.z = (random() - 0.5) * 0.16;
      rock.scaling.set(scale * (0.8 + random() * 0.45), scale * (0.75 + random() * 0.3), scale);
      rock.receiveShadows = true;
      rock.isPickable = false;
      build.shadowCasters.push(rock);
    });

    scene.meshes
      .filter((mesh) => mesh.name.startsWith("desert-rock-"))
      .slice(0, instances.length)
      .forEach((mesh) => mesh.setEnabled(false));

    report(62, `CC0 岩石就绪（1 源网格 + ${instances.length - 1} 实例）`);
    return true;
  } catch (error) {
    console.warn("CC0 岩石载入失败，保留程序化岩石。", error);
    report(62, "CC0 岩石不可用，已保留程序化岩石");
    return false;
  }
}

export async function createWorld(canvas: HTMLCanvasElement, initialProfile: RenderProfile, report: ProgressReporter): Promise<WorldController> {
  report(8, "启动 Babylon.js 渲染器…");
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true, premultipliedAlpha: false }, true);
  engine.setHardwareScalingLevel(initialProfile.hardwareScale);
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.48, 0.62, 0.7, 1);
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.0044;
  scene.fogColor = new Color3(0.62, 0.67, 0.66);
  scene.ambientColor = new Color3(0.14, 0.12, 0.09);

  const camera = new ArcRotateCamera("cinematic-camera", Math.PI * 0.18, Math.PI * 0.34, 56, new Vector3(-2, 1, 0), scene);
  camera.setTarget(new Vector3(19, 1.6, -2.4));
  camera.setPosition(new Vector3(33, 3.3, 5.4));
  camera.minZ = 0.08;
  camera.maxZ = 540;
  camera.lowerRadiusLimit = 2.2;
  camera.upperRadiusLimit = 118;
  camera.lowerBetaLimit = 0.1;
  camera.upperBetaLimit = Math.PI * 0.49;
  camera.wheelPrecision = 14;
  camera.pinchPrecision = 50;
  camera.panningSensibility = 90;
  camera.angularSensibilityX = 1150;
  camera.angularSensibilityY = 1150;
  camera.inertia = 0.74;
  camera.attachControl(canvas, true);

  report(18, "载入 CC0 旷野 HDRI…");
  const environment = CubeTexture.CreateFromPrefilteredData("./assets/hdr/goegap_128.env", scene);
  environment.gammaSpace = false;
  scene.environmentTexture = environment;
  scene.environmentIntensity = 0.9;
  const skybox = scene.createDefaultSkybox(environment, true, 460, 0.27);
  if (skybox) {
    skybox.name = "desert-hdri-sky";
    skybox.infiniteDistance = true;
    skybox.isPickable = false;
  }

  const sun = new DirectionalLight("desert-sun", new Vector3(-0.62, -0.78, -0.35), scene);
  sun.position.set(58, 82, 35);
  sun.diffuse = new Color3(1, 0.78, 0.51);
  sun.specular = new Color3(1, 0.7, 0.42);
  sun.intensity = 4.4;
  sun.autoCalcShadowZBounds = true;

  const sky = new HemisphericLight("sky-fill", new Vector3(0, 1, 0), scene);
  sky.diffuse = new Color3(0.58, 0.68, 0.76);
  sky.groundColor = new Color3(0.2, 0.13, 0.07);
  sky.specular = new Color3(0.15, 0.16, 0.17);
  sky.intensity = 0.64;

  report(30, "构建 PBR 材质系统…");
  const materials = createMaterials(scene);
  report(48, "按经文比例搭建会幕与营寨…");
  const build = buildWorld(scene, materials, initialProfile);
  // Independent GLB assets share the scene, but do not depend on one another.
  // Keep the progress monotonic while each loader retains its own fallback.
  let assetProgress = 48;
  const assetReport: ProgressReporter = (progress, status) => {
    assetProgress = Math.max(assetProgress, progress);
    report(assetProgress, status);
  };
  const [, authoredRocksReady, authoredArkReady] = await Promise.all([
    loadAuthoredTabernacleShell(scene, materials, build, assetReport),
    loadCc0EnvironmentRocks(scene, initialProfile, build, assetReport),
    loadAuthoredArk(scene, build, assetReport),
  ]);
  canvas.dataset.arkAsset = authoredArkReady ? "authored-ready" : "procedural-fallback";
  canvas.dataset.rockAsset = authoredRocksReady ? "authored-ready" : "procedural-fallback";
  report(61, "布置院外人物、牛羊与飞鸟…");
  const campLife = await createCampLife(scene, initialProfile.level, build.shadowCasters);
  const walk = createWalk(scene, canvas);
  const arkDisplay = createArkDisplay(scene, camera);
  let mode: "orbit" | "walk" | "exhibit" = "orbit";
  canvas.dataset.visitMode = mode;

  report(63, "烘入级联动态阴影…");
  const shadow = new CascadedShadowGenerator(initialProfile.shadowMapSize, sun);
  shadow.numCascades = initialProfile.cascades;
  shadow.lambda = 0.84;
  shadow.shadowMaxZ = 135;
  shadow.autoCalcDepthBounds = true;
  shadow.stabilizeCascades = true;
  shadow.usePercentageCloserFiltering = true;
  shadow.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
  shadow.bias = 0.00045;
  shadow.normalBias = 0.018;
  build.shadowCasters.forEach((mesh) => {
    if (mesh !== scene.getMeshByName("wilderness-ground")) shadow.addShadowCaster(mesh);
  });

  report(74, "启用 ACES、环境遮蔽与辉光…");
  const pipeline = new DefaultRenderingPipeline("cinematic-pipeline", true, scene, [camera, walk.camera]);
  pipeline.samples = initialProfile.antialiasSamples;
  pipeline.fxaaEnabled = true;
  pipeline.imageProcessingEnabled = true;
  pipeline.imageProcessing.toneMappingEnabled = true;
  pipeline.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  pipeline.imageProcessing.exposure = 1.22;
  pipeline.imageProcessing.contrast = 1.12;
  pipeline.bloomEnabled = initialProfile.bloom;
  pipeline.bloomThreshold = 0.72;
  pipeline.bloomWeight = 0.22;
  pipeline.bloomKernel = 56;
  pipeline.sharpenEnabled = initialProfile.level !== "mobile";
  pipeline.sharpen.edgeAmount = 0.22;
  pipeline.sharpen.colorAmount = 1; // Keep base luminance equal to the unsharpened mobile profile.

  const glow = new GlowLayer("fire-glow", scene, { blurKernelSize: initialProfile.level === "mobile" ? 16 : 32 });
  glow.intensity = initialProfile.bloom ? 0.34 : 0.14;

  let ssao: SSAO2RenderingPipeline | null = null;
  const createSsao = () => {
    if (ssao || !QUALITY_PROFILES[currentQuality].ssao) return;
    ssao = new SSAO2RenderingPipeline("grounding-ssao", scene, { ssaoRatio: 0.5, blurRatio: 0.5 });
    ssao.radius = 1.8;
    ssao.totalStrength = 0.78;
    ssao.expensiveBlur = false;
    ssao.samples = 8;
    scene.postProcessRenderPipelineManager.attachCamerasToRenderPipeline("grounding-ssao", [camera, walk.camera]);
  };

  let currentQuality = initialProfile.level;
  createSsao();

  let cutawayEnabled = false;
  const setCutaway = (enabled: boolean) => {
    if (enabled && mode === "walk") return;
    cutawayEnabled = enabled;
    build.cutawayMeshes.forEach((mesh) => mesh.setEnabled(!enabled));
    if (!enabled) build.veilMeshes.forEach((mesh) => mesh.setEnabled(true));
  };

  let nightEnabled = false;
  const setNight = (enabled: boolean) => {
    nightEnabled = enabled;
    if (enabled) {
      sun.direction.set(-0.35, -0.42, 0.16);
      sun.diffuse = new Color3(0.36, 0.44, 0.72);
      sun.intensity = 0.92;
      sky.diffuse = new Color3(0.13, 0.19, 0.34);
      sky.groundColor = new Color3(0.035, 0.025, 0.04);
      sky.intensity = 0.46;
      scene.environmentIntensity = 0.42;
      scene.fogColor = new Color3(0.12, 0.14, 0.22);
      scene.fogDensity = 0.0075;
      pipeline.imageProcessing.exposure = 1.08;
      build.warmLights.forEach((light, index) => { light.intensity = index === 0 ? 16 : 7; });
    } else {
      sun.direction.set(-0.62, -0.78, -0.35);
      sun.diffuse = new Color3(1, 0.78, 0.51);
      sun.intensity = 4.4;
      sky.diffuse = new Color3(0.58, 0.68, 0.76);
      sky.groundColor = new Color3(0.2, 0.13, 0.07);
      sky.intensity = 0.64;
      scene.environmentIntensity = 0.9;
      scene.fogColor = new Color3(0.62, 0.67, 0.66);
      scene.fogDensity = 0.0044;
      pipeline.imageProcessing.exposure = 1.22;
      build.warmLights.forEach((light, index) => { light.intensity = index === 0 ? 11 : index === 1 ? 5 : 1.2; });
    }
  };

  interface CameraTween {
    fromPosition: Vector3;
    fromTarget: Vector3;
    toPosition: Vector3;
    toTarget: Vector3;
    elapsed: number;
    duration: number;
  }
  let tween: CameraTween | null = null;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const moveCamera = (position: Vector3, target: Vector3, duration = 1.45) => {
    if (reducedMotion) {
      camera.setTarget(target);
      camera.setPosition(position);
      tween = null;
      return;
    }
    tween = {
      fromPosition: camera.position.clone(),
      fromTarget: camera.target.clone(),
      toPosition: position,
      toTarget: target,
      elapsed: 0,
      duration,
    };
  };

  const leaveVisitorMode = () => {
    if (mode === "orbit") return;
    if (mode === "exhibit") arkDisplay.exit();
    if (mode === "walk") walk.stop();
    mode = "orbit";
    canvas.dataset.visitMode = mode;
    scene.activeCamera = camera;
    camera.attachControl(canvas, true);
  };

  const goToStation = (index: number) => {
    const station = STATIONS[index];
    if (!station) return;
    leaveVisitorMode();
    setCutaway(Boolean(station.interior));
    build.veilMeshes.forEach((mesh) => mesh.setEnabled(station.key !== "ark"));
    if (station.key === "ark") {
      build.incenseSmoke.stop();
      build.incenseSmoke.reset();
    } else {
      build.incenseSmoke.start();
    }
    build.markers.forEach((marker) => {
      marker.visibility = 0;
      marker.isPickable = false;
    });
    const position = Vector3.FromArray(station.camera);
    const target = Vector3.FromArray(station.target);
    if (matchMedia("(max-width: 760px)").matches) {
      position.addInPlace(position.subtract(target).normalize().scale(station.key === "ark" ? 2.2 : 1.5));
      target.y -= station.key === "ark" ? 1.05 : 1.15;
    }
    moveCamera(position, target);
  };

  const overview = () => {
    leaveVisitorMode();
    setCutaway(false);
    build.incenseSmoke.start();
    build.markers.forEach((marker) => {
      marker.visibility = 0.62;
      marker.isPickable = true;
    });
    moveCamera(new Vector3(43, 30, 43), new Vector3(...SCENE_CONFIG.overview.target), 1.7);
  };

  const setQuality = (level: QualityLevel) => {
    currentQuality = level;
    campLife.setQuality(level);
    const profile = QUALITY_PROFILES[level];
    engine.setHardwareScalingLevel(profile.hardwareScale);
    pipeline.samples = profile.antialiasSamples;
    pipeline.bloomEnabled = profile.bloom;
    pipeline.sharpenEnabled = level !== "mobile";
    glow.intensity = profile.bloom ? 0.34 : 0.14;
    shadow.numCascades = profile.cascades;
    shadow.mapSize = profile.shadowMapSize;
    if (profile.ssao) createSsao();
    else if (ssao) {
      scene.postProcessRenderPipelineManager.detachCamerasFromRenderPipeline("grounding-ssao", [camera, walk.camera]);
      ssao.dispose();
      ssao = null;
    }
    engine.resize();
  };

  let stationListener: (index: number) => void = () => undefined;
  scene.onPointerObservable.add((pointerInfo) => {
    if (mode === "orbit" && pointerInfo.type === PointerEventTypes.POINTERPICK) {
      const picked = pointerInfo.pickInfo?.pickedMesh;
      const index = picked?.metadata?.stationIndex;
      if (typeof index === "number") stationListener(index);
    }
  });

  let markerTime = 0;
  let proximityListener: (index: number | null) => void = () => undefined;
  let proximityStation: number | null = null;
  let nextWalkPick = 0;
  const arkIndex = STATIONS.findIndex((station) => station.key === "ark");
  const veilIndex = STATIONS.findIndex((station) => station.key === "veil");
  const startWalk = (resume = false) => {
    if (mode === "exhibit") arkDisplay.exit();
    mode = "walk";
    canvas.dataset.visitMode = mode;
    tween = null;
    camera.detachControl();
    setCutaway(false);
    build.incenseSmoke.start();
    build.markers.forEach((marker) => { marker.visibility = 0; marker.isPickable = false; });
    nextWalkPick = 0;
    proximityStation = null;
    proximityListener(null);
    walk.start(resume);
  };

  const inspectArk = () => {
    if (mode === "walk" && walk.findVisibleStation(proximityStation) !== veilIndex) return false;
    if (mode === "walk") walk.stop();
    mode = "exhibit";
    canvas.dataset.visitMode = mode;
    tween = null;
    scene.activeCamera = camera;
    camera.attachControl(canvas, true);
    build.incenseSmoke.stop();
    build.incenseSmoke.reset();
    canvas.dataset.exhibitReady = "false";
    arkDisplay.enter();
    // Entering the studio swaps reflection textures and shadow shader variants.
    // Expose actual readiness so visual capture does not record a partial frame.
    void scene.whenReadyAsync().then(() => {
      if (mode === "exhibit" && !scene.isDisposed) canvas.dataset.exhibitReady = "true";
    });
    canvas.dataset.arkView = "overall";
    proximityStation = arkIndex;
    proximityListener(arkIndex);
    return true;
  };
  let headingListener: (degrees: number, label: string) => void = () => undefined;
  let currentHeading = 0;
  let currentHeadingLabel = "北";
  let lastReportedHeading = Number.NaN;
  const headingLabels = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
  const stationPositions = STATIONS.map((station) => Vector3.FromArray(station.position));
  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
    campLife.update(Math.min(.25, engine.getDeltaTime() / 1000), mode !== "exhibit", mode === "walk" ? walk.camera.position : undefined);
    markerTime += dt;
    if (!reducedMotion) {
      build.markers.forEach((marker, index) => {
        marker.position.y = marker.metadata.baseY + Math.sin(markerTime * 1.8 + index * 0.65) * 0.08;
        const scale = 0.93 + Math.sin(markerTime * 2.2 + index) * 0.07;
        marker.scaling.setAll(scale);
      });
      build.flameMeshes.forEach((flame, index) => {
        flame.scaling.y = 0.5 + Math.sin(markerTime * 8 + index * 0.75) * 0.13;
      });
      build.warmLights.forEach((light, index) => {
        const base = nightEnabled ? (index === 0 ? 16 : 7) : (index === 0 ? 11 : index === 1 ? 5 : 1.2);
        light.intensity = base * (0.94 + Math.sin(markerTime * 9.3 + index * 1.7) * 0.06);
      });
    }
    if (tween) {
      tween.elapsed += dt;
      const raw = Math.min(1, tween.elapsed / tween.duration);
      const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      const position = Vector3.Lerp(tween.fromPosition, tween.toPosition, eased);
      const target = Vector3.Lerp(tween.fromTarget, tween.toTarget, eased);
      camera.setTarget(target);
      camera.setPosition(position);
      if (raw >= 1) tween = null;
    }

    let nearestIndex: number | null = proximityStation;
    if (mode === "walk") {
      walk.move(dt);
      nextWalkPick -= dt;
      if (nextWalkPick <= 0) {
        nearestIndex = walk.findVisibleStation(proximityStation);
        nextWalkPick = 0.1;
      }
    } else if (mode === "orbit") {
      nearestIndex = null;
      let nearestTargetDistance = Infinity;
      stationPositions.forEach((stationPosition, index) => {
        const targetDistance = Vector3.Distance(camera.target, stationPosition);
        const cameraDistance = Vector3.Distance(camera.position, stationPosition);
        if (targetDistance < 3.8 && cameraDistance < 28 && targetDistance < nearestTargetDistance) {
          nearestIndex = index;
          nearestTargetDistance = targetDistance;
        }
      });
    }
    if (nearestIndex !== proximityStation) {
      proximityStation = nearestIndex;
      proximityListener(proximityStation);
    }

    const forward = mode === "walk" ? walk.camera.getForwardRay(1).direction : camera.target.subtract(camera.position);
    if (forward.lengthSquared() > 0.0001) {
      currentHeading = headingFromScene(forward.x, forward.z);
      currentHeadingLabel = headingLabels[Math.round(currentHeading / 45) % headingLabels.length];
      const delta = Number.isNaN(lastReportedHeading)
        ? 360
        : Math.abs(((currentHeading - lastReportedHeading + 540) % 360) - 180);
      if (delta >= 0.5) {
        lastReportedHeading = currentHeading;
        headingListener(currentHeading, currentHeadingLabel);
      }
    }
  });

  report(88, "编译着色器与后处理管线…");
  await scene.whenReadyAsync();
  scene.freezeActiveMeshes();
  scene.unfreezeActiveMeshes();
  report(100, "场景就绪");

  engine.runRenderLoop(() => scene.render());
  const resize = () => engine.resize();
  window.addEventListener("resize", resize);

  return {
    engine,
    scene,
    camera,
    startWalk,
    inspectArk,
    setArkView: (view) => {
      if (mode !== "exhibit") return;
      arkDisplay.focus(view);
      canvas.dataset.arkView = view;
    },
    setWalkPaused: walk.pause,
    setWalkInput: walk.input,
    goToStation,
    overview,
    viewCamp: () => {
      leaveVisitorMode();
      setCutaway(false);
      build.markers.forEach(marker => { marker.visibility = 0; marker.isPickable = false; });
      const portrait = matchMedia("(max-width: 760px)").matches;
      moveCamera(portrait ? new Vector3(55, 7.5, 31) : new Vector3(45, 5.2, 18),
        portrait ? new Vector3(31, -1.2, 0) : new Vector3(31, 1.4, 0));
    },
    setCampMoving: campLife.setMoving,
    getCampMoving: campLife.getMoving,
    getCampStatus: campLife.getStatus,
    setCutaway,
    getCutaway: () => cutawayEnabled,
    setNight,
    getNight: () => nightEnabled,
    setQuality,
    getQuality: () => currentQuality,
    onStationPicked: (listener) => { stationListener = listener; },
    onProximityChanged: (listener) => {
      proximityListener = listener;
      listener(proximityStation);
    },
    onHeadingChanged: (listener) => {
      headingListener = listener;
      listener(currentHeading, currentHeadingLabel);
    },
    dispose: () => {
      window.removeEventListener("resize", resize);
      walk.dispose();
      campLife.dispose();
      scene.dispose();
      engine.dispose();
    },
  };
}
