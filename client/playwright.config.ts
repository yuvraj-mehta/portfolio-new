import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4174";
const outDir = "node_modules/.cache/portfolio-preview";

export default defineConfig({
  testDir: "./tests",
  outputDir: "node_modules/.cache/portfolio-results",
  use: {
    baseURL,
    browserName: "chromium",
    channel: process.env.PW_CHANNEL,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  },
  webServer: {
    // Exercise production assets without overwriting the deployable dist directory.
    command: `npm run build -- --outDir ${outDir} && npm run preview -- --outDir ${outDir} --host 127.0.0.1 --port 4174 --strictPort`,
    url: baseURL,
    env: { VITE_HOSTED_CHAT: "true", VITE_API_BASE_URL: baseURL, VITE_CODING_API_BASE_URL: `${baseURL}/api` },
  },
});
