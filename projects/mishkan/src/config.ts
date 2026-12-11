import { CUBIT, cubits, RECONSTRUCTION } from "./domain/geometry-contract";

export type QualityLevel = "high" | "balanced" | "mobile";

export interface RenderProfile {
  level: QualityLevel;
  label: string;
  hardwareScale: number;
  shadowMapSize: number;
  cascades: number;
  ssao: boolean;
  bloom: boolean;
  antialiasSamples: number;
  dustCapacity: number;
}

export const QUALITY_PROFILES: Record<QualityLevel, RenderProfile> = {
  high: {
    level: "high",
    label: "高",
    hardwareScale: 1,
    shadowMapSize: 2048,
    cascades: 4,
    ssao: true,
    bloom: true,
    antialiasSamples: 4,
    dustCapacity: 900,
  },
  balanced: {
    level: "balanced",
    label: "均衡",
    hardwareScale: 1.25,
    shadowMapSize: 1024,
    cascades: 3,
    ssao: true,
    bloom: true,
    antialiasSamples: 2,
    dustCapacity: 480,
  },
  mobile: {
    level: "mobile",
    label: "节能",
    hardwareScale: 1.65,
    shadowMapSize: 1024,
    cascades: 2,
    ssao: false,
    bloom: false,
    antialiasSamples: 1,
    dustCapacity: 160,
  },
};

export function detectQuality(): QualityLevel {
  const touch = matchMedia("(pointer: coarse)").matches;
  const narrow = innerWidth < 760;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 4;

  if (touch || narrow || reducedMotion || memory <= 4 || cores <= 4) return "mobile";
  if (memory >= 12 && cores >= 8 && devicePixelRatio <= 2.2) return "high";
  return "balanced";
}

export const SCENE_CONFIG = {
  cubit: CUBIT,
  courtyardLength: cubits(RECONSTRUCTION.dimensionsInCubits.courtyard.length),
  courtyardWidth: cubits(RECONSTRUCTION.dimensionsInCubits.courtyard.width),
  courtyardHeight: cubits(RECONSTRUCTION.dimensionsInCubits.courtyard.height),
  tentLength: cubits(RECONSTRUCTION.dimensionsInCubits.tent.length),
  tentWidth: cubits(RECONSTRUCTION.dimensionsInCubits.tent.width),
  tentHeight: cubits(RECONSTRUCTION.dimensionsInCubits.tent.height),
  worldSize: 280,
  overview: {
    alpha: Math.PI * 0.18,
    beta: Math.PI * 0.34,
    radius: 56,
    target: [-2, 1.0, 0] as [number, number, number],
  },
};
