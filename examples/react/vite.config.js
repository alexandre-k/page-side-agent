import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The demo site's agent network (../site) is served at /agent/.
export default defineConfig({ plugins: [react()], publicDir: "../site", server: { fs: { allow: ["../.."] } } });
