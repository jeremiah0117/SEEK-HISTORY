import {
  AbstractMesh, Color3, Mesh, MeshBuilder, PBRMaterial, Scene, TransformNode, VertexBuffer, VertexData,
} from "@babylonjs/core";

export interface CampPerson {
  /** Ground origin, local +Z forward. The caller owns position and heading. */
  root: TransformNode;
  /** Nine merged rendering meshes, suitable for the existing shadow render list. */
  meshes: AbstractMesh[];
  /** Cumulative path distance in metres, speed in metres/second, time in seconds. */
  animate(distance: number, speed: number, time: number): void;
  /** Does not dispose the material shared by other camp people. */
  dispose(): void;
}

const surfaceCache = new WeakMap<Scene, PBRMaterial>();
function sharedSurface(scene: Scene): PBRMaterial {
  const existing = surfaceCache.get(scene);
  if (existing && scene.materials.includes(existing)) return existing;
  const material = new PBRMaterial("camp-person-matte-surface", scene);
  material.albedoColor = Color3.White();
  material.metallic = 0;
  material.roughness = .93;
  material.environmentIntensity = .72;
  surfaceCache.set(scene, material);
  return material;
}

interface ClothRing { y: number; x: number; z: number }

/** Restrained T3 background figure; no identity, rank, ethnicity or ritual is inferred. */
export function createCampPerson(scene: Scene, index: number, height = 1.72): CampPerson {
  const variant = ((Math.trunc(index) % 4) + 4) % 4;
  const name = `camp-person-${index}`;
  const root = new TransformNode(name, scene);
  const stature = Math.max(1.65, Math.min(1.8, Number.isFinite(height) ? height : 1.72));
  root.scaling.setAll(stature / 1.725);
  root.metadata = {
    evidenceTier: "t3", role: "unnamed-camp-adult", heightMetres: stature,
    interpretation: "Generic plain-robed artistic figure, not a portrait or an attested costume reconstruction",
  };
  const material = sharedSurface(scene);
  const meshes: Mesh[] = [];
  const linen = Color3.FromHexString(["#d4c6a8", "#b6a68c", "#d5cbb9", "#b4a58b"][variant]);
  const skin = Color3.FromHexString(["#a97956", "#b58a64", "#986d4f", "#b0825d"][variant]);
  const leather = Color3.FromHexString("#584331");
  const hair = Color3.FromHexString("#343028");

  function tint(mesh: Mesh, color: Color3): Mesh {
    const colors: number[] = [];
    for (let n = 0; n < mesh.getTotalVertices(); n++) colors.push(color.r, color.g, color.b, 1);
    mesh.setVerticesData(VertexBuffer.ColorKind, colors);
    // Procedural cloth and Babylon primitives must expose matching attributes to merge.
    if (!mesh.isVerticesDataPresent(VertexBuffer.UVKind)) {
      mesh.setVerticesData(VertexBuffer.UVKind, new Float32Array(mesh.getTotalVertices() * 2));
    }
    mesh.useVertexColors = true;
    mesh.hasVertexAlpha = false;
    mesh.material = material;
    return mesh;
  }

  function oval(id: string, at: [number, number, number], size: [number, number, number], color: Color3): Mesh {
    const mesh = MeshBuilder.CreateSphere(`${name}-${id}`, { diameter: 1, segments: 6 }, scene);
    mesh.position.set(...at);
    mesh.scaling.set(...size);
    return tint(mesh, color);
  }

  function tapered(id: string, at: [number, number, number], length: number, top: number, bottom: number, color: Color3): Mesh {
    const mesh = MeshBuilder.CreateCylinder(`${name}-${id}`, {
      height: length, diameterTop: top, diameterBottom: bottom, tessellation: 12,
    }, scene);
    mesh.position.set(...at);
    return tint(mesh, color);
  }

  // Elliptical cloth sections give shoulders, waist and hanging folds a separate silhouette.
  function cloth(id: string, rings: ClothRing[], color: Color3, folds = .008): Mesh {
    const segments = 24;
    const positions: number[] = [], indices: number[] = [], normals: number[] = [];
    for (const ring of rings) for (let j = 0; j < segments; j++) {
      const a = j / segments * Math.PI * 2;
      const fold = folds * (Math.cos(a * 8) + .35 * Math.cos(a * 12));
      positions.push(Math.cos(a) * (ring.x + fold), ring.y, Math.sin(a) * (ring.z + fold));
    }
    for (let r = 0; r < rings.length - 1; r++) for (let j = 0; j < segments; j++) {
      const next = (j + 1) % segments;
      const a = r * segments + j, b = r * segments + next;
      indices.push(a, a + segments, b, b, a + segments, b + segments);
    }
    const bottom = positions.length / 3;
    positions.push(0, rings[0].y, 0);
    const top = positions.length / 3;
    positions.push(0, rings[rings.length - 1].y, 0);
    for (let j = 0; j < segments; j++) {
      const next = (j + 1) % segments;
      const upper = (rings.length - 1) * segments;
      indices.push(bottom, j, next, top, upper + next, upper + j);
    }
    VertexData.ComputeNormals(positions, indices, normals);
    const data = new VertexData();
    data.positions = positions;
    data.indices = indices;
    data.normals = normals;
    const mesh = new Mesh(`${name}-${id}`, scene);
    data.applyToMesh(mesh);
    return tint(mesh, color);
  }

  function merge(id: string, parts: Mesh[], parent: TransformNode): Mesh {
    for (const part of parts) part.computeWorldMatrix(true);
    const mesh = Mesh.MergeMeshes(parts, true, true, undefined, false, false);
    if (!mesh) throw new Error(`Could not merge ${name}-${id}`);
    mesh.name = `${name}-${id}`;
    mesh.parent = parent;
    mesh.material = material;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    mesh.metadata = { evidenceTier: "t3", campPerson: index, part: id };
    meshes.push(mesh);
    return mesh;
  }

  const torso = new TransformNode(`${name}-torso-pivot`, scene);
  torso.parent = root;
  const upper = cloth("tunic", [
    { y: .98, x: .163, z: .108 }, { y: 1.07, x: .146, z: .099 },
    { y: 1.24, x: .18, z: .115 }, { y: 1.38, x: .204, z: .109 },
    { y: 1.43, x: .165, z: .094 }, { y: 1.465, x: .072, z: .062 },
  ], linen);
  const belt = cloth("cord-belt", [
    { y: 1.052, x: .155, z: .107 }, { y: 1.07, x: .155, z: .107 },
  ], leather, 0);
  merge("tunic-and-cord", [upper, belt,
    oval("cord-knot", [.024, 1.061, .115], [.027, .032, .019], leather),
    tapered("cord-end", [.031, .987, .126], .132, .009, .007, leather),
  ], torso);

  const skirt = new TransformNode(`${name}-hem-pivot`, scene);
  skirt.parent = root;
  merge("hanging-robe", [cloth("robe", [
    { y: .245, x: .23, z: .157 }, { y: .42, x: .225, z: .147 },
    { y: .69, x: .199, z: .132 }, { y: .96, x: .167, z: .112 },
    { y: 1.06, x: .149, z: .103 },
  ], linen, .009)], skirt);

  const head = new TransformNode(`${name}-head-pivot`, scene);
  head.parent = torso;
  head.position.y = 1.455;
  merge("head-and-neck", [
    tapered("neck", [0, .025, 0], .1, .074, .078, skin),
    oval("head", [0, .145, .004], [.166, .234, .176], skin),
    oval("hair", [0, .221, -.006], [.171, .098, .17], hair),
    oval("left-ear", [-.083, .137, .004], [.028, .052, .028], skin),
    oval("right-ear", [.083, .137, .004], [.028, .052, .028], skin),
    oval("nose", [0, .134, .092], [.031, .045, .031], skin),
    oval("left-eye", [-.029, .16, .085], [.009, .006, .004], hair),
    oval("right-eye", [.029, .16, .085], [.009, .006, .004], hair),
  ], head);

  const arms: { shoulder: TransformNode; elbow: TransformNode; side: number }[] = [];
  const feet: { pivot: TransformNode; side: number }[] = [];
  for (const side of [-1, 1]) {
    const shoulder = new TransformNode(`${name}-shoulder-${side}`, scene);
    shoulder.parent = torso;
    shoulder.position.set(side * .202, 1.373, 0);
    shoulder.rotation.z = side * .13;
    merge(`sleeve-${side}`, [
      oval(`shoulder-cloth-${side}`, [0, -.027, 0], [.156, .155, .17], linen),
      tapered(`sleeve-cloth-${side}`, [0, -.137, 0], .235, .15, .12, linen),
    ], shoulder);
    const elbow = new TransformNode(`${name}-elbow-${side}`, scene);
    elbow.parent = shoulder;
    elbow.position.y = -.235;
    merge(`forearm-and-hand-${side}`, [
      tapered(`forearm-${side}`, [0, -.109, 0], .215, .077, .051, skin),
      oval(`wrist-${side}`, [0, -.207, 0], [.054, .052, .052], skin),
      oval(`hand-${side}`, [0, -.258, .008], [.063, .106, .044], skin),
      oval(`thumb-${side}`, [-side * .029, -.238, .017], [.027, .054, .025], skin),
    ], elbow);
    arms.push({ shoulder, elbow, side });

    // Independent legs remain mostly concealed by the ankle-length robe.
    const foot = new TransformNode(`${name}-foot-pivot-${side}`, scene);
    foot.parent = root;
    foot.position.x = side * .083;
    const strap = MeshBuilder.CreateBox(`${name}-sandal-strap-${side}`, { width: .094, height: .012, depth: .047 }, scene);
    strap.position.set(0, .077, .054);
    tint(strap, leather);
    merge(`leg-and-sandal-${side}`, [
      tapered(`lower-leg-${side}`, [0, .234, 0], .342, .105, .061, skin),
      oval(`foot-${side}`, [0, .059, .047], [.094, .081, .185], skin),
      oval(`sandal-sole-${side}`, [0, .014, .048], [.111, .028, .218], leather), strap,
    ], foot);
    feet.push({ pivot: foot, side });
  }

  let motion = 0;
  let previousTime: number | null = null;
  return {
    root, meshes,
    animate(distance, speed, time) {
      if (!Number.isFinite(distance) || !Number.isFinite(speed) || !Number.isFinite(time)) return;
      const elapsed = previousTime === null ? 1 / 60 : Math.max(0, Math.min(.1, time - previousTime));
      previousTime = time;
      const target = Math.min(1, Math.max(0, Math.abs(speed) / .72));
      motion += (target - motion) * (1 - Math.exp(-elapsed * 9));
      // Two footfalls per 1.30 m cycle: roughly 0.65 m per step.
      const phase = distance / 1.30 * Math.PI * 2;
      const sway = Math.sin(phase) * motion;
      torso.position.y = (1 - Math.cos(phase * 2)) * .006 * motion + Math.sin(time * 1.6 + variant) * .0015;
      torso.rotation.z = sway * .008;
      torso.rotation.y = sway * .018;
      skirt.rotation.z = sway * .006;
      skirt.rotation.x = Math.sin(phase * 2) * .009 * motion;
      head.rotation.y = Math.sin(time * .46 + variant * 1.3) * .045;
      for (const arm of arms) {
        arm.shoulder.rotation.x = arm.side * sway * .24 - .035;
        arm.elbow.rotation.x = -.09 - Math.max(0, arm.side * sway) * .12;
      }
      for (const foot of feet) {
        const legPhase = phase + (foot.side < 0 ? Math.PI : 0);
        foot.pivot.position.z = Math.cos(legPhase) * .158 * motion;
        foot.pivot.position.y = Math.max(0, Math.sin(legPhase)) * .045 * motion;
      }
    },
    dispose() { root.dispose(false, false); },
  };
}
