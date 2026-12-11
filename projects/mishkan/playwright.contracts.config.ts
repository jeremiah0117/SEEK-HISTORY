import { defineConfig } from "@playwright/test";

// Geometry/content tests instantiate Babylon NullEngine; no browser or server.
export default defineConfig({
  testDir: "./tests",
  testMatch: ["geometry-contract.spec.ts", "authored-ark.spec.ts", "adaptive-quality.spec.ts", "npc-motion.spec.ts"],
  timeout: 15_000,
  outputDir: "test-results/contracts",
});
