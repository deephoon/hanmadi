import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/*.test.ts", "apps/mobile/src/**/*.test.ts"],
    exclude: ["**/*.ui.test.ts", "**/*.ui.test.tsx"],
  },
});
