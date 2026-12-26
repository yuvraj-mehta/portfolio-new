/**
 * build-portfolio-knowledge.ts
 *
 * Rebuild the client snapshot from the server's canonical portfolio.json.
 * This is a local build step. Deployment is handled separately.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientRoot = path.resolve(__dirname, "../");
const repoRoot = path.resolve(clientRoot, "../");

// Read canonical data from server
const serverPortfolioPath = path.join(
  repoRoot,
  "server/src/data/portfolio.json"
);

if (!fs.existsSync(serverPortfolioPath)) {
  console.error(
    `❌ Source not found: ${serverPortfolioPath}\n   Make sure the server/src/data/portfolio.json file exists.`
  );
  process.exit(1);
}

const ragPayload = JSON.parse(fs.readFileSync(serverPortfolioPath, "utf-8"));

// Write generated knowledge file to client root
const outputPath = path.join(clientRoot, "portfolioKnowledge.generated.json");
fs.writeFileSync(outputPath, JSON.stringify(ragPayload, null, 2));
console.log(`✅ RAG payload written to ${outputPath}`);
console.log(`   Version: ${ragPayload.meta?.version ?? "unknown"}`);
