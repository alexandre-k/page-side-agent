import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// <page-side-agent> is a custom element, not a Vue component; the demo site is served at /.
export default defineConfig({
  plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === "page-side-agent" } } })],
  publicDir: "../site",
  server: { fs: { allow: ["../.."] } },
});
