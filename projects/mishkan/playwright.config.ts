import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  use: {
    baseURL: process.env.MISHKAN_TEST_URL ?? "http://127.0.0.1:4173",
    trace: "retain-on-failure",
    launchOptions: {
      executablePath: process.env.MISHKAN_CHROME_PATH ?? (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : undefined),
    },
  },
  webServer: process.env.MISHKAN_TEST_URL ? undefined : {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    port: 4173,
    reuseExistingServer: false,
  },
  projects: [
    { name: "geometry-contract", testMatch: ["geometry-contract.spec.ts", "authored-ark.spec.ts", "adaptive-quality.spec.ts", "npc-motion.spec.ts"] },
    { name: "desktop-chromium", testIgnore: ["geometry-contract.spec.ts", "authored-ark.spec.ts", "adaptive-quality.spec.ts", "npc-motion.spec.ts"], use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile-chromium", testIgnore: ["geometry-contract.spec.ts", "authored-ark.spec.ts", "adaptive-quality.spec.ts", "npc-motion.spec.ts"], use: { ...devices["Pixel 7"] } },
  ],
});
