import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/database/**/*.test.ts"],
    globalSetup: "tests/database/global-setup.ts",
    fileParallelism: false,
  },
});
