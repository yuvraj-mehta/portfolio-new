import { readFileSync } from "node:fs";
import { retrieveContext } from "./retrieve.service.js";
import { generateAnswer } from "./generate.service.js";

const { projects } = JSON.parse(readFileSync(new URL("../../data/portfolio.json", import.meta.url), "utf8"));

// Only generate answers with retrieved evidence. The browser can always
// answer from its bundled snapshot if search or generation fails.
export async function askPortfolio(query, history = []) {
  const contexts = await retrieveContext(query, 5);
  if (!contexts?.length) return;
  const answer = await generateAnswer(query, contexts, history);
  if (!answer?.trim()) return;
  const sources = projects.filter(p => contexts.some(c => c.chunkType === "project" &&
    c.title?.split(" — ")[0] === p.name)).map(p => `[${p.name}](/projects/${p.id})`);
  return sources.length ? answer + "\n\nRelated case studies · " + sources.join(" · ") : answer;
}
