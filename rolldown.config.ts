import { defineConfig } from "rolldown";

// Left unminified on purpose: the server minifies each install's copy after
// renaming the payload keys, and a readable dist keeps diffs reviewable.
export default defineConfig({
  input: "src/main.ts",
  output: { file: "dist/challenge.js", format: "iife" },
  transform: { target: "es2017" },
});
