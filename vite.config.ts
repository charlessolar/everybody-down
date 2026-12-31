import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";
export default defineConfig({
  base: "./",
  server: { hmr: false },
  plugins: [viteSingleFile()],
  build: { chunkSizeWarningLimit: 6000, target: "es2022" },
  test: { testTimeout: 40000, include: ["tests/**/*.test.ts"], coverage: { provider: "v8", include: ["src/rules/**"], thresholds: { lines: 70 }, reporter: ["text-summary"] } },
});
