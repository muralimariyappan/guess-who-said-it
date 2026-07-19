import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The game core is pure — no DOM, no Ably — so it runs in plain Node.
    environment: "node",
    include: ["lib/**/*.test.ts"],
  },
});
