import reconstruction from "./reconstruction.json" with { type: "json" };

/** Shared content uses [east, north, up] in metres, never renderer coordinates. */
export type PositionENU = readonly [east: number, north: number, up: number];
export type ScenePosition = [x: number, y: number, z: number];
export const RECONSTRUCTION = reconstruction;
export const CUBIT = reconstruction.units.metersPerCubit;
export const cubits = (value: number): number => value * CUBIT;

// Babylon's current scene: +X east, +Y up, -Z north. This adapter is not a
// glTF/Unreal importer; mesh winding, normals and transforms need separate QA.
export function toScene([east, north, up]: PositionENU): ScenePosition {
  return [east, up, -north];
}

export function fromScene([x, y, z]: readonly [number, number, number]): PositionENU {
  return [x, -z, y];
}

export function headingFromScene(x: number, z: number): number {
  return (Math.atan2(x, -z) * 180 / Math.PI + 360) % 360;
}

const dimensions = reconstruction.dimensionsInCubits;
const frontX = reconstruction.layoutInMeters.tentFrontEast;
export const SANCTUARY = {
  frontX,
  // Existing exhibition floor, not a claim about a biblical raised floor.
  floorTopY: 0.05,
  backX: frontX - cubits(dimensions.tent.length),
  veilX: frontX - cubits(20),
  arkCenterX: frontX - cubits(25),
  incenseX: frontX - cubits(20) + reconstruction.layoutInMeters.incenseOffsetEastOfVeil,
};

export const ARK_GEOMETRY = {
  length: cubits(dimensions.ark.length),
  width: cubits(dimensions.ark.width),
  height: cubits(dimensions.ark.height),
  coverLength: cubits(dimensions.cover.length),
  coverWidth: cubits(dimensions.cover.width),
  // Remaining dimensions and the yaw are explicitly reconstruction decisions.
  coverThickness: 0.037,
  longAxisYaw: Math.PI / 2,
  ringDiameter: 0.15,
  ringTube: 0.026,
  ringOffset: 0.095,
  poleLength: 2.25,
  poleDiameter: 0.055,
  ringHeightFraction: 0.23,
};

export function claimsForStation(key: string) {
  if (key === "ark") return reconstruction.claims.filter((claim) => claim.id.startsWith("ark.") || claim.id === "unit.cubit");
  if (key === "veil" || key === "coverings") return reconstruction.claims.filter((claim) => claim.id.startsWith("tent."));
  return [];
}
