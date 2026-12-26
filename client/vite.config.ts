import { staticPreviews } from "./scripts/metadata";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 5173,
  },
  plugins: [
    react(),
    staticPreviews(new URL(loadEnv(mode,process.cwd()).VITE_SITE_URL || "https://yuvraj-mehta.vercel.app").origin),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
