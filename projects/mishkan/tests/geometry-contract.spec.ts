import { expect, test } from "@playwright/test";
import { NullEngine, PBRMaterial, Scene, TransformNode, Vector3, VertexBuffer, type Mesh } from "@babylonjs/core";
import { CUBIT, fromScene, headingFromScene, RECONSTRUCTION, SANCTUARY, toScene } from "../src/domain/geometry-contract";
import { STATIONS } from "../src/content";
import { SCENE_CONFIG } from "../src/config";
import { makeArk } from "../src/scene";
import { createGoldLeaf, type MishkanMaterials } from "../src/materials";

function arkFixture() {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const root = new TransformNode("fixture-root", scene);
  const gold = new PBRMaterial("fixture-gold", scene);
  makeArk(scene, { gold, goldLeaf: gold } as MishkanMaterials, root, [], []);
  scene.meshes.forEach((mesh) => mesh.computeWorldMatrix(true));
  return { scene, dispose: () => { scene.dispose(); engine.dispose(); } };
}

test("one scale source; asymmetric ENU fixture round-trips without swapping axes", () => {
  expect(CUBIT).toBe(0.445);
  expect(SCENE_CONFIG.cubit).toBe(CUBIT);
  const mapped = toScene([1, 2, 3]);
  expect(mapped).toEqual([1, 3, -2]);
  expect(fromScene(mapped)).toEqual([1, 2, 3]);
  expect(toScene([1, 0, 0])[0]).toBe(1);
  expect(toScene([0, 0, 1])[1]).toBe(1);
  expect(toScene([0, 1, 0])[2]).toBe(-1);
});

test("compass uses north 0, east 90, south 180 and west 270 degrees", () => {
  for (const [x, z, heading] of [[0, -1, 0], [1, 0, 90], [0, 1, 180], [-1, 0, 270], [1, -1, 45]]) {
    expect(headingFromScene(x, z)).toBeCloseTo(heading, 8);
  }
  const ark = STATIONS.find((station) => station.key === "ark")!;
  expect(headingFromScene(ark.target[0] - ark.camera[0], ark.target[2] - ark.camera[2])).toBe(270);
});

test("claim identifiers and provenance stay resolvable without pretending scholarly approval", () => {
  expect(RECONSTRUCTION.status).toBe("engineering-draft-not-scholarly-approved");
  const sourceIds = RECONSTRUCTION.sources.map((source) => source.id);
  const claimIds = RECONSTRUCTION.claims.map((claim) => claim.id);
  expect(new Set(sourceIds).size).toBe(sourceIds.length);
  expect(new Set(claimIds).size).toBe(claimIds.length);
  for (const claim of RECONSTRUCTION.claims) {
    expect(["t1", "t2", "t3"]).toContain(claim.tier);
    expect(["applied", "partial", "open-defect"]).toContain(claim.implementation);
    expect(claim.sources.length).toBeGreaterThan(0);
    expect(claim.locator.length).toBeGreaterThan(0);
    claim.sources.forEach((sourceId) => expect(sourceIds).toContain(sourceId));
  }
  RECONSTRUCTION.sources.forEach((source) => expect(new URL(source.url).protocol).toBe("https:"));
  expect(claimIds).toContain(RECONSTRUCTION.units.claimId);
  for (const id of ["ark.axis", "unit.cubit"]) {
    const claim = RECONSTRUCTION.claims.find((entry) => entry.id === id)!;
    expect(claim.tier).toBe("t3");
    expect(claim.basis).toBe("engineering-assumption");
    expect(RECONSTRUCTION.decisions.some((decision) => decision.claimId === id && decision.status === "provisional")).toBe(true);
  }
  expect(RECONSTRUCTION.claims.find((claim) => claim.id === "ark.ring-location")?.implementation).toBe("partial");
  expect(RECONSTRUCTION.claims.find((claim) => claim.id === "ark.cherubim-form")?.tier).toBe("t3");
});

test("actual cover mesh measures 2.5 by 1.5 cubits, with no former 7.5 cm expansion", () => {
  const fixture = arkFixture();
  try {
    const body = fixture.scene.getMeshByName("ark-acacia-overlaid-inside-and-out")!;
    const lid = fixture.scene.getMeshByName("pure-gold-atonement-cover")!;
    const bodySize = body.getBoundingInfo().boundingBox.extendSize.scale(2);
    const coverSize = lid.getBoundingInfo().boundingBox.extendSize.scale(2);
    expect(bodySize.x).toBeCloseTo(1.1125, 6);
    expect(bodySize.y).toBeCloseTo(0.6675, 6);
    expect(bodySize.z).toBeCloseTo(0.6675, 6);
    expect(coverSize.x).toBeCloseTo(1.1125, 6);
    expect(coverSize.z).toBeCloseTo(0.6675, 6);
    expect(lid.position.y - coverSize.y / 2).toBeCloseTo(bodySize.y, 6);
    const worldSize = lid.getBoundingInfo().boundingBox.maximumWorld.subtract(lid.getBoundingInfo().boundingBox.minimumWorld);
    expect(worldSize.x).toBeCloseTo(0.6675, 6);
    expect(worldSize.z).toBeCloseTo(1.1125, 6);
  } finally { fixture.dispose(); }
});

test("all four ring apertures align with their pole and have real radial clearance", () => {
  const fixture = arkFixture();
  try {
    const rings = fixture.scene.meshes.filter((mesh) => mesh.name === "ark-ring") as Mesh[];
    const poles = fixture.scene.meshes.filter((mesh) => mesh.name.startsWith("ark-gold-overlaid-acacia-pole")) as Mesh[];
    expect(rings).toHaveLength(4);
    expect(poles).toHaveLength(2);
    for (const ring of rings) {
      const pole = poles.find((candidate) => Math.sign(candidate.position.z) === Math.sign(ring.position.z))!;
      const ringAxis = Vector3.TransformNormal(Vector3.Up(), ring.getWorldMatrix()).normalize();
      const poleAxis = Vector3.TransformNormal(Vector3.Up(), pole.getWorldMatrix()).normalize();
      expect(Math.abs(Vector3.Dot(ringAxis, poleAxis))).toBeCloseTo(1, 6);
      const offset = ring.getAbsolutePosition().subtract(pole.getAbsolutePosition());
      expect(Vector3.Cross(offset, poleAxis).length()).toBeLessThan(0.000001);
      const vertices = ring.getVerticesData(VertexBuffer.PositionKind)!;
      const apertureRadii: number[] = [];
      for (let i = 0; i < vertices.length; i += 3) apertureRadii.push(Math.hypot(vertices[i], vertices[i + 2]));
      const poleSize = pole.getBoundingInfo().boundingBox.extendSize.scale(2);
      expect(Math.min(...apertureRadii) - Math.max(poleSize.x, poleSize.z) / 2).toBeGreaterThan(0.03);
      expect(Math.abs(offset.dot(poleAxis))).toBeLessThan(poleSize.y / 2);
    }
    const body = fixture.scene.getMeshByName("ark-acacia-overlaid-inside-and-out")!;
    for (const pole of poles) {
      const radius = pole.getBoundingInfo().boundingBox.extendSize.x;
      expect(Math.abs(pole.position.z) - radius - body.getBoundingInfo().boundingBox.extendSize.z).toBeGreaterThan(0.05);
    }
  } finally { fixture.dispose(); }
});

test("complete Ark assembly stays inside selected inner-room envelope; station and mesh agree", () => {
  const fixture = arkFixture();
  try {
    const node = fixture.scene.getTransformNodeByName("ark")!;
    const station = STATIONS.find((entry) => entry.key === "ark")!;
    expect(node.position.x).toBeCloseTo(-17.8, 6);
    expect(station.position[0]).toBeCloseTo(node.position.x, 6);
    expect(station.target[0]).toBeCloseTo(node.position.x, 6);
    expect(SANCTUARY.veilX).toBeCloseTo(-15.575, 6);
    for (const mesh of fixture.scene.meshes) {
      const bounds = mesh.getBoundingInfo().boundingBox;
      expect(bounds.minimumWorld.x).toBeGreaterThan(-20.025 + 0.2);
      expect(bounds.maximumWorld.x).toBeLessThan(-15.575 - 0.2);
      expect(bounds.minimumWorld.z).toBeGreaterThan(-2.225 + 0.2);
      expect(bounds.maximumWorld.z).toBeLessThan(2.225 - 0.2);
      for (const claimId of mesh.metadata?.claimIds ?? []) {
        expect(RECONSTRUCTION.claims.some((claim) => claim.id === claimId)).toBe(true);
      }
    }
    const actualLongAxis = Vector3.TransformNormal(Vector3.Right(), node.computeWorldMatrix(true)).normalize();
    expect(Math.abs(Vector3.Dot(actualLongAxis, Vector3.Forward()))).toBeCloseTo(1, 6);
    for (const axis of [Vector3.Right(), Vector3.Up(), Vector3.Forward()]) {
      expect(Vector3.TransformNormal(axis, node.getWorldMatrix()).length()).toBeCloseTo(1, 6);
    }
  } finally { fixture.dispose(); }
});

test("neutral gold has no grayscale height texture misinterpreted as an RGB normal map", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const gold = createGoldLeaf(scene);
    expect(gold.metallic).toBe(1);
    expect(gold.roughness).toBeGreaterThan(0);
    expect(gold.bumpTexture).toBeNull();
    expect(gold.metadata.surfaceDetail).toBe("awaiting-baked-normal");
  } finally { scene.dispose(); engine.dispose(); }
});
