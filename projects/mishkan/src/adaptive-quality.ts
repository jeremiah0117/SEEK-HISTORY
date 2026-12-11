import type { QualityLevel } from "./config";

// Deliberately only lowers named profiles; never mutates or merges scene meshes.
export class AdaptiveQuality {
  private enabled = true;
  private warmupUntil: number;
  private slowSince: number | null = null;
  private slowSamples = 0;
  private lastSample: number | null = null;
  private lastQuality: QualityLevel | null = null;

  constructor(now: number) { this.warmupUntil = now + 12_000; }

  reset(now: number): void {
    this.warmupUntil = now + 12_000;
    this.slowSince = null;
    this.slowSamples = 0;
    this.lastSample = null;
  }

  disable(now: number): void {
    this.enabled = false;
    this.reset(now);
  }

  sample(now: number, fps: number, visible: boolean, quality: QualityLevel): QualityLevel | null {
    if (!this.enabled) return null;
    if (this.lastQuality !== null && quality !== this.lastQuality) this.reset(now);
    this.lastQuality = quality;
    if (!visible || !Number.isFinite(fps) || fps <= 0) {
      this.reset(now);
      return null;
    }
    // Do not count a suspended/throttled timer as a sustained rendering sample.
    if (this.lastSample !== null && (now - this.lastSample > 2_000 || now < this.lastSample)) this.reset(now);
    this.lastSample = now;
    if (now < this.warmupUntil || quality === "mobile") return null;
    if (fps >= 24) {
      this.slowSince = null;
      this.slowSamples = 0;
      return null;
    }
    this.slowSince ??= now;
    this.slowSamples += 1;
    if (this.slowSamples < 6 || now - this.slowSince < 4_200) return null;
    const next = quality === "high" ? "balanced" : "mobile";
    this.lastQuality = next;
    this.reset(now);
    return next;
  }
}
