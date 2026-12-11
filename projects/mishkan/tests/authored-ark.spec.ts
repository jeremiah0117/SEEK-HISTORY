import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getBounds, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { AbstractMesh, AssetContainer, LoadAssetContainerAsync, NullEngine, PBRMaterial, Scene, TransformNode, Vector3 } from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { ARK_GEOMETRY, SANCTUARY } from "../src/domain/geometry-contract";
import { attachAuthoredArk, makeArk } from "../src/scene";
import type { MishkanMaterials } from "../src/materials";

const assetPath = resolve("public/assets/models/ark_lion_reference_v1.glb");
const readAsset = () => new NodeIO().registerExtensions(ALL_EXTENSIONS).read(assetPath);

test("actual GLB contains two lion busts, four wings, four rings and two poles within budget", async () => {
  const document = await readAsset();
  const root = document.getRoot();
  const nodes = root.listNodes().filter((node) => node.getMesh());
  for (const [pattern, count] of [[/^Lion_(Left|Right)$/, 2], [/^Wing_(Left|Right)_-?1$/, 4], [/^Ark_Ring_-?1_-?1$/, 4], [/^Ark_Pole_-?1$/, 2]] as const) {
    expect(nodes.filter((node) => pattern.test(node.getName()))).toHaveLength(count);
  }
  const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
  const triangles = primitives.reduce((sum, primitive) => sum + (primitive.getIndices()?.getCount() ?? 0) / 3, 0);
  expect(triangles).toBeGreaterThan(10_000);
  expect(triangles).toBeLessThanOrEqual(250_000);
  expect(primitives.length).toBeLessThanOrEqual(80);
  for (const node of nodes.filter((node) => /^Lion_/.test(node.getName()))) {
    expect(node.getExtras().evidence_tier).toBe("t3");
    expect(node.getExtras().visual_basis).toBe("user_reference");
  }
});

test("actual quantized GLB has nominal chest/cover dimensions and low aligned rings", async () => {
  const nodes = (await readAsset()).getRoot().listNodes();
  for (const [name, dimensions] of [
    ["Ark_Body_GoldOverlay", [ARK_GEOMETRY.length, ARK_GEOMETRY.height, ARK_GEOMETRY.width]],
    ["Ark_Cover_MercySeat", [ARK_GEOMETRY.coverLength, ARK_GEOMETRY.coverThickness, ARK_GEOMETRY.coverWidth]],
  ] as const) {
    const node = nodes.find((entry) => entry.getName() === name)!;
    expect(node).toBeTruthy();
    const bounds = getBounds(node);
    dimensions.forEach((dimension, axis) => expect(bounds.max[axis] - bounds.min[axis]).toBeCloseTo(dimension, 3));
    if (name === "Ark_Cover_MercySeat") expect(bounds.min[1]).toBeCloseTo(ARK_GEOMETRY.height, 3);
  }
  const poles = nodes.filter((node) => /^Ark_Pole_-?1$/.test(node.getName()));
  for (const ring of nodes.filter((node) => /^Ark_Ring_-?1_-?1$/.test(node.getName()))) {
    const center = ring.getWorldTranslation();
    expect(center[1]).toBeCloseTo(ARK_GEOMETRY.height * ARK_GEOMETRY.ringHeightFraction, 5);
    const pole = poles.find((node) => Math.sign(node.getWorldTranslation()[2]) === Math.sign(center[2]))!;
    expect(center[1]).toBeCloseTo(pole.getWorldTranslation()[1], 5);
    expect(center[2]).toBeCloseTo(pole.getWorldTranslation()[2], 5);
    const ringBounds = getBounds(ring);
    // A hole along the long (X) axis has only the tube thickness along X,
    // and the larger circular diameter in its perpendicular Y/Z plane.
    expect(ringBounds.max[0] - ringBounds.min[0]).toBeCloseTo(ARK_GEOMETRY.ringTube, 3);
    const matrix = ring.getWorldMatrix();
    const positions = ring.getMesh()!.listPrimitives()[0].getAttribute("POSITION")!;
    let apertureRadius = Infinity;
    for (let vertex = 0; vertex < positions.getCount(); vertex += 1) {
      const [x, y, z] = positions.getElement(vertex, []);
      const worldY = matrix[1]*x + matrix[5]*y + matrix[9]*z + matrix[13];
      const worldZ = matrix[2]*x + matrix[6]*y + matrix[10]*z + matrix[14];
      apertureRadius = Math.min(apertureRadius, Math.hypot(worldY-center[1], worldZ-center[2]));
    }
    expect(apertureRadius - ARK_GEOMETRY.poleDiameter/2).toBeGreaterThan(.03);
    const bounds = getBounds(pole);
    expect(bounds.max[0] - bounds.min[0]).toBeCloseTo(ARK_GEOMETRY.poleLength, 3);
    expect(Math.abs(center[0])).toBeLessThan(ARK_GEOMETRY.poleLength / 2);
  }
});

function runtimeFixture() {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const root = new TransformNode("mishkan-world", scene);
  const gold = new PBRMaterial("fixture-gold", scene);
  const shadows: AbstractMesh[] = [];
  makeArk(scene, { gold, goldLeaf: gold } as MishkanMaterials, root, shadows, []);
  return { scene, shadows, dispose: () => { scene.dispose(); engine.dispose(); } };
}

test("real GLB Babylon import preserves handedness and atomically replaces fallback shadows", async () => {
  const fixture = runtimeFixture();
  try {
    // NullEngine verifies actual geometry/placement only. Texture/shader appearance
    // is intentionally left to browser visual QA; skipping materials avoids a DOM.
    const container = await LoadAssetContainerAsync(await readFile(assetPath), fixture.scene, {
      pluginExtension: ".glb", pluginOptions: { gltf: { skipMaterials: true } },
    });
    const root = container.meshes.find((mesh) => mesh.name === "__root__")!;
    const quaternion = root.rotationQuaternion!.clone();
    const scaling = root.scaling.clone();
    const oldCasters = [...fixture.shadows];
    const placement = attachAuthoredArk(fixture.scene, container, fixture.shadows);
    expect(root.rotationQuaternion!.equals(quaternion)).toBe(true);
    expect(root.scaling.equals(scaling)).toBe(true);
    expect(root.parent).toBe(placement);
    expect(placement.position.x).toBeCloseTo(SANCTUARY.arkCenterX, 6);
    expect(placement.position.y).toBeCloseTo(SANCTUARY.floorTopY, 6);
    expect(fixture.scene.getTransformNodeByName("ark")!.isEnabled()).toBe(false);
    expect(fixture.shadows.some((mesh) => oldCasters.includes(mesh))).toBe(false);
    expect(fixture.scene.metadata.arkAsset.status).toBe("authored-ready");
    const meshes = container.meshes.filter((mesh) => mesh.getTotalVertices() > 0);
    for (const mesh of meshes) {
      mesh.computeWorldMatrix(true);
      const bounds = mesh.getBoundingInfo().boundingBox;
      expect(bounds.minimumWorld.x).toBeGreaterThan(SANCTUARY.backX + .2);
      expect(bounds.maximumWorld.x).toBeLessThan(SANCTUARY.veilX - .2);
      expect(bounds.minimumWorld.z).toBeGreaterThan(-2.025);
      expect(bounds.maximumWorld.z).toBeLessThan(2.025);
      expect(bounds.minimumWorld.y).toBeGreaterThan(SANCTUARY.floorTopY - .001);
    }
    const axis = Vector3.TransformNormal(Vector3.Right(), placement.computeWorldMatrix(true)).normalize();
    expect(Math.abs(Vector3.Dot(axis, Vector3.Forward()))).toBeCloseTo(1, 6);
    const cover = meshes.find((mesh) => mesh.name === "Ark_Cover_MercySeat")!;
    const coverSize = cover.getBoundingInfo().boundingBox.maximumWorld.subtract(cover.getBoundingInfo().boundingBox.minimumWorld);
    expect(coverSize.x).toBeCloseTo(ARK_GEOMETRY.width, 3);
    expect(coverSize.z).toBeCloseTo(ARK_GEOMETRY.length, 3);
    expect(cover.getBoundingInfo().boundingBox.minimumWorld.y).toBeCloseTo(SANCTUARY.floorTopY + ARK_GEOMETRY.height, 3);
  } finally { fixture.dispose(); }
});

test("rejected authored container leaves the working fallback and its shadows intact", () => {
  const fixture = runtimeFixture();
  const container = new AssetContainer(fixture.scene);
  try {
    const shadows = [...fixture.shadows];
    expect(() => attachAuthoredArk(fixture.scene, container, fixture.shadows)).toThrow();
    expect(fixture.scene.getTransformNodeByName("ark")!.isEnabled()).toBe(true);
    expect(fixture.shadows).toEqual(shadows);
    expect(fixture.scene.getTransformNodeByName("authored-ark-placement")).toBeNull();
  } finally { container.dispose(); fixture.dispose(); }
});
